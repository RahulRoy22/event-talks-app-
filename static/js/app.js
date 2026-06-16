document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements
    const refreshBtn = document.getElementById("refresh-btn");
    const refreshIcon = document.getElementById("refresh-icon");
    const refreshText = document.getElementById("refresh-text");
    const retryBtn = document.getElementById("retry-btn");
    const lastUpdatedText = document.getElementById("last-updated-text");
    const statusDot = document.querySelector(".status-dot");
    const loadingState = document.getElementById("loading-state");
    const errorState = document.getElementById("error-state");
    const errorMessage = document.getElementById("error-message");
    const timelineContainer = document.getElementById("timeline-container");
    
    // Theme Toggle Elements
    const themeToggle = document.getElementById("theme-toggle");
    
    // Composer Elements
    const composerPlaceholder = document.getElementById("composer-placeholder");
    const composerActive = document.getElementById("composer-active");
    const tweetTextarea = document.getElementById("tweet-textarea");
    const tweetSubmitBtn = document.getElementById("tweet-submit-btn");
    const charCount = document.getElementById("char-count");
    const progressCircle = document.getElementById("progress-ring-circle");
    
    // Link Preview Elements
    const linkPreviewTitle = document.getElementById("link-preview-title");
    const linkPreviewDesc = document.getElementById("link-preview-desc");
    const linkPreviewDomain = document.getElementById("link-preview-domain");
    
    // Preset Buttons
    const presetButtons = document.querySelectorAll(".preset-btn");

    // State
    let releaseNotesData = [];
    let parsedUpdates = []; // Flattened list of individual updates
    let selectedUpdate = null;
    let activePreset = "punchy";

    // Progress circle math
    const radius = 12;
    const circumference = 2 * Math.PI * radius;
    if (progressCircle) {
        progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
        progressCircle.style.strokeDashoffset = circumference;
    }

    // Initialize Theme
    const initTheme = () => {
        const savedTheme = localStorage.getItem("theme") || "dark";
        document.body.setAttribute("data-theme", savedTheme);
        updateThemeIcon(savedTheme);
    };

    const updateThemeIcon = (theme) => {
        const icon = themeToggle.querySelector("i");
        if (theme === "light") {
            icon.className = "fa-solid fa-sun";
        } else {
            icon.className = "fa-solid fa-moon";
        }
    };

    themeToggle.addEventListener("click", () => {
        const currentTheme = document.body.getAttribute("data-theme");
        const newTheme = currentTheme === "light" ? "dark" : "light";
        document.body.setAttribute("data-theme", newTheme);
        localStorage.setItem("theme", newTheme);
        updateThemeIcon(newTheme);
    });

    // Fetch Release Notes
    const fetchReleaseNotes = async (forceRefresh = false) => {
        showLoading(true);
        if (forceRefresh) {
            refreshIcon.classList.add("spin");
            refreshText.textContent = "Syncing...";
            statusDot.classList.add("syncing");
        }

        try {
            const response = await fetch(`/api/release-notes?refresh=${forceRefresh}`);
            if (!response.ok) {
                throw new Error(`Server responded with status ${response.status}`);
            }
            const result = await response.json();
            
            if (result.status === "success") {
                releaseNotesData = result.data;
                lastUpdatedText.textContent = `Synced: ${result.last_updated}`;
                
                // Parse HTML contents into structured updates
                parseAllEntries(releaseNotesData);
                renderTimeline();
                showLoading(false);
                
                // Clear active tweet selection if we refreshed
                clearTweetComposer();
            } else {
                throw new Error(result.message || "Failed to load feed data");
            }
        } catch (error) {
            console.error("Error fetching release notes:", error);
            showError(error.message);
        } finally {
            refreshIcon.classList.remove("spin");
            refreshText.textContent = "Refresh";
            statusDot.classList.remove("syncing");
        }
    };

    const showLoading = (isLoading) => {
        if (isLoading) {
            loadingState.classList.remove("hidden");
            errorState.classList.add("hidden");
            timelineContainer.classList.add("hidden");
        } else {
            loadingState.classList.add("hidden");
        }
    };

    const showError = (message) => {
        loadingState.classList.add("hidden");
        timelineContainer.classList.add("hidden");
        errorState.classList.remove("hidden");
        errorMessage.textContent = message;
    };

    // DOM HTML Parser
    const parseAllEntries = (entries) => {
        parsedUpdates = [];
        let globalIdCounter = 0;

        entries.forEach(entry => {
            const dateStr = entry.title;
            const link = entry.link;
            const updated = entry.updated;
            const htmlContent = entry.content;

            if (!htmlContent) return;

            // Use browser DOMParser to parse HTML content
            const parser = new DOMParser();
            const doc = parser.parseFromString(htmlContent, "text/html");
            const children = Array.from(doc.body.children);

            let currentType = "";
            let currentNodes = [];

            children.forEach(node => {
                if (node.tagName === "H3") {
                    // Save previous type if we had one
                    if (currentType && currentNodes.length > 0) {
                        parsedUpdates.push(createUpdateObject(globalIdCounter++, dateStr, link, updated, currentType, currentNodes));
                    }
                    currentType = node.textContent.trim();
                    currentNodes = [];
                } else {
                    currentNodes.push(node);
                }
            });

            // Handle trailing group
            if (currentType && currentNodes.length > 0) {
                parsedUpdates.push(createUpdateObject(globalIdCounter++, dateStr, link, updated, currentType, currentNodes));
            }
        });
    };

    const createUpdateObject = (id, dateStr, link, updated, type, nodes) => {
        // Render the nodes back to HTML
        const html = nodes.map(n => n.outerHTML).join("");
        
        // Extract raw text for sharing/tweeting
        const text = nodes.map(n => n.textContent).join("\n").trim();
        
        return {
            id: `update-${id}`,
            date: dateStr,
            link: link,
            updated: updated,
            type: type,
            html: html,
            text: text
        };
    };

    // Render Timeline on page
    const renderTimeline = () => {
        timelineContainer.innerHTML = "";
        
        if (parsedUpdates.length === 0) {
            timelineContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-folder-open"></i>
                    <p>No release notes found in the feed.</p>
                </div>`;
            timelineContainer.classList.remove("hidden");
            return;
        }

        // Group updates by date
        const grouped = {};
        parsedUpdates.forEach(update => {
            if (!grouped[update.date]) {
                grouped[update.date] = [];
            }
            grouped[update.date].push(update);
        });

        // Loop through dates and create sections
        Object.keys(grouped).forEach(date => {
            const dateGroup = document.createElement("div");
            dateGroup.className = "day-group";

            const dayHeader = document.createElement("div");
            dayHeader.className = "day-header";
            dayHeader.innerHTML = `
                <span class="day-date">${date}</span>
                <span class="day-line"></span>
            `;
            dateGroup.appendChild(dayHeader);

            const updatesGrid = document.createElement("div");
            updatesGrid.className = "updates-grid";

            grouped[date].forEach(update => {
                const card = document.createElement("div");
                card.className = "update-card";
                card.id = update.id;
                card.setAttribute("data-type", update.type);

                card.innerHTML = `
                    <div class="card-header">
                        <span class="type-tag" data-type="${update.type}">${update.type}</span>
                        <div class="card-actions">
                            <button class="card-action-btn tweet-quick-btn" title="Tweet this update">
                                <i class="fa-brands fa-x-twitter"></i>
                            </button>
                        </div>
                    </div>
                    <div class="card-body">
                        ${update.html}
                    </div>
                `;

                // Select card logic
                card.addEventListener("click", (e) => {
                    // If quick tweet button is clicked, don't just select it but scroll/open composer too
                    selectUpdate(update.id);
                });

                // Quick tweet button stop propagation
                const quickBtn = card.querySelector(".tweet-quick-btn");
                quickBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    selectUpdate(update.id);
                    // Focus textarea for user convenience
                    tweetTextarea.focus();
                });

                updatesGrid.appendChild(card);
            });

            dateGroup.appendChild(updatesGrid);
            timelineContainer.appendChild(dateGroup);
        });

        timelineContainer.classList.remove("hidden");
    };

    // Select Update Action
    const selectUpdate = (updateId) => {
        // Highlight card in UI
        document.querySelectorAll(".update-card").forEach(card => {
            card.classList.remove("selected");
        });
        
        const selectedCard = document.getElementById(updateId);
        if (selectedCard) {
            selectedCard.classList.add("selected");
        }

        // Find update details
        selectedUpdate = parsedUpdates.find(u => u.id === updateId);
        if (selectedUpdate) {
            showTweetComposer(selectedUpdate);
        }
    };

    // Tweet Composer Management
    const showTweetComposer = (update) => {
        composerPlaceholder.classList.add("hidden");
        composerActive.classList.remove("hidden");

        // Update Link Preview details
        linkPreviewTitle.textContent = `BigQuery Release Notes - ${update.date}`;
        
        // Clean text preview for link card
        let descText = update.text.replace(/\s+/g, ' ');
        if (descText.length > 120) {
            descText = descText.substring(0, 117) + "...";
        }
        linkPreviewDesc.textContent = descText;

        // Parse domain
        try {
            const urlObj = new URL(update.link);
            linkPreviewDomain.textContent = urlObj.hostname;
        } catch (e) {
            linkPreviewDomain.textContent = "docs.cloud.google.com";
        }

        // Generate draft based on active preset
        generateTweetDraft();
    };

    const clearTweetComposer = () => {
        selectedUpdate = null;
        composerPlaceholder.classList.remove("hidden");
        composerActive.classList.add("hidden");
        tweetTextarea.value = "";
    };

    // Tweet Generation Engine
    const generateTweetDraft = () => {
        if (!selectedUpdate) return;

        const date = selectedUpdate.date;
        const type = selectedUpdate.type;
        const link = selectedUpdate.link;
        
        // Extract a summarized sentence for the tweet body
        let cleanText = selectedUpdate.text;
        
        // Remove markdown or HTML character artifacts if any
        cleanText = cleanText.replace(/\s+/g, ' '); // collapse whitespace
        
        // Truncate logic depending on style to avoid overall 280-char limit
        const limitMap = {
            "punchy": 140,
            "detailed": 110,
            "formal": 120
        };
        const textLimit = limitMap[activePreset] || 120;
        
        let summarizedText = cleanText;
        if (cleanText.length > textLimit) {
            summarizedText = cleanText.substring(0, textLimit - 3) + "...";
        }

        let tweetText = "";
        
        if (activePreset === "punchy") {
            tweetText = `⚡ New BigQuery ${type} (${date})!

"${summarizedText}"

Read the updates here: ${link} #BigQuery #GoogleCloud`;
        } else if (activePreset === "detailed") {
            tweetText = `📢 Google Cloud Release Updates

🔹 Service: BigQuery
🔹 Type: ${type}
🔹 Update: ${summarizedText}

Full release notes here:
🔗 ${link}
#GCP #BigQuery #DataEngineering`;
        } else {
            // Professional
            tweetText = `Google Cloud has announced a BigQuery update regarding: ${type}.

Key detail: "${summarizedText}"

For complete integration and documentation details, visit: ${link} #BigQuery #CloudComputing`;
        }

        tweetTextarea.value = tweetText;
        updateCharCount();
    };

    // Preset Selection click handler
    presetButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            presetButtons.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            activePreset = btn.getAttribute("data-preset");
            generateTweetDraft();
        });
    });

    // Character Counter & SVG Progress Ring logic
    const updateCharCount = () => {
        const text = tweetTextarea.value;
        const length = text.length;
        const remaining = 280 - length;
        
        charCount.textContent = remaining;

        // Reset classes
        const counterWrapper = document.querySelector(".character-counter-wrapper");
        counterWrapper.classList.remove("char-warning", "char-danger");

        // Style states
        if (remaining <= 20 && remaining >= 0) {
            counterWrapper.classList.add("char-warning");
            if (progressCircle) progressCircle.style.stroke = "var(--color-deprecated)";
        } else if (remaining < 0) {
            counterWrapper.classList.add("char-danger");
            if (progressCircle) progressCircle.style.stroke = "var(--color-issue)";
        } else {
            if (progressCircle) progressCircle.style.stroke = "var(--twitter-blue)";
        }

        // Disable button if over limit or empty
        tweetSubmitBtn.disabled = (length === 0 || remaining < 0);

        // Update progress ring offset
        if (progressCircle) {
            const percentage = Math.min(length / 280, 1);
            const offset = circumference - (percentage * circumference);
            progressCircle.style.strokeDashoffset = offset;
        }
    };

    tweetTextarea.addEventListener("input", updateCharCount);

    // Web Intent Twitter Publish Action
    tweetSubmitBtn.addEventListener("click", () => {
        const text = tweetTextarea.value;
        if (!text) return;
        
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(twitterIntentUrl, "_blank");
    });

    // Refresh Events
    refreshBtn.addEventListener("click", () => fetchReleaseNotes(true));
    retryBtn.addEventListener("click", () => fetchReleaseNotes(true));

    // Boot
    initTheme();
    fetchReleaseNotes(false);
});
