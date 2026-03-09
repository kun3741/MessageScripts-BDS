/**
 * @name MessageScripts
 * @author kun3741
 * @version 1.0.0
 * @description Adds a button to the chat box for saving, editing, and quickly inserting message templates.
 */

module.exports = class MessageScripts {
    constructor() {
        this.scripts = [];
        this.buttonId = "message-scripts-btn";
    }

    start() {
        const savedScripts = BdApi.Data.load("MessageScripts", "scripts") || [];
        this.scripts = savedScripts.map(script => 
            typeof script === "string" ? { name: script.substring(0, 20) + "...", text: script } : script
        );
        
        this.observer = new MutationObserver((mutations) => {
            for (const m of mutations) {
                if (m.addedNodes.length > 0 && document.querySelector('div[class*="channelTextArea_"]')) {
                    this.injectButton();
                }
            }
        });
        
        this.observer.observe(document.body, { childList: true, subtree: true });
        setTimeout(() => this.injectButton(), 1000); 
    }

    stop() {
        if (this.observer) this.observer.disconnect();
        const btn = document.getElementById(this.buttonId);
        if (btn) btn.remove();
    }

    injectButton() {
        if (document.getElementById(this.buttonId)) return;

        const textArea = document.querySelector('div[class*="channelTextArea_"]');
        if (!textArea) return;

        const buttonsContainer = textArea.querySelector('div[class*="buttons_"]');
        if (!buttonsContainer) return;

        const btn = document.createElement("button");
        btn.id = this.buttonId;
        btn.style.cssText = "background: transparent; border: none; cursor: pointer; padding: 4px; margin-right: 4px; color: #c5c6ca; display: flex; align-items: center; justify-content: center;";
        
        btn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>`;
        
        btn.onmouseenter = () => btn.style.color = "var(--interactive-hover)";
        btn.onmouseleave = () => btn.style.color = "#c5c6ca"; 
        
        btn.onclick = () => this.openMenu();

        buttonsContainer.insertBefore(btn, buttonsContainer.firstChild);
    }

    openMenu() {
        const React = BdApi.React;
        const plugin = this;

        function ScriptsModal() {
            const [scripts, setScripts] = React.useState(plugin.scripts);
            const [editIndex, setEditIndex] = React.useState(-1);
            const [nameInput, setNameInput] = React.useState("");
            const [textInput, setTextInput] = React.useState("");

            const saveBtnText = editIndex !== -1 ? "Save Changes" : "Add Template";
            const saveBtnColor = editIndex !== -1 ? "#2ba04f" : "#5865f2";

            const handleInsert = (text) => {
                const closeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent === 'Close');
                if (closeBtn) closeBtn.click();
                plugin.insertText(text);
            };

            const inputStyles = {
                width: "100%",
                boxSizing: "border-box",
                background: "var(--bg-overlay-3, #1e1f22)",
                color: "var(--text-normal)",
                border: "1px solid #5c5e66",
                borderRadius: "6px",
                padding: "10px",
                marginBottom: "10px",
                fontSize: "14px",
                fontFamily: "inherit",
                outline: "none"
            };

            return React.createElement("div", { style: { display: "flex", flexDirection: "column", width: "100%", boxSizing: "border-box", overflowX: "hidden" } },
                
                // Scripts List
                React.createElement("div", { style: { maxHeight: "250px", overflowY: "auto", paddingRight: "5px", marginBottom: "15px" } }, [
                    scripts.length === 0 ? React.createElement("div", { style: { color: "var(--text-muted)", textAlign: "center", padding: "10px" } }, "No saved templates") : null,
                    
                    ...scripts.map((s, index) => React.createElement("div", {
                        key: index,
                        style: {
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "10px",
                            marginBottom: "8px",
                            background: editIndex === index ? "var(--background-modifier-selected)" : "var(--background-secondary)",
                            borderRadius: "6px",
                            border: editIndex === index ? "1px solid #5865f2" : "1px solid transparent"
                        }
                    }, [
                        React.createElement("div", {
                            style: { flexGrow: 1, cursor: "pointer", overflow: "hidden", marginRight: "10px" },
                            onClick: () => handleInsert(s.text)
                        }, [
                            React.createElement("strong", { style: { display: "block", color: "var(--text-normal)", fontSize: "15px", marginBottom: "4px" } }, s.name),
                            React.createElement("span", { style: { display: "block", color: "var(--text-muted)", fontSize: "13px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, s.text.replace(/\n/g, ' '))
                        ]),
                        React.createElement("div", { style: { display: "flex", gap: "6px" } }, [
                            React.createElement("button", {
                                style: { background: "#4e5058", color: "white", border: "none", borderRadius: "4px", padding: "6px 8px", cursor: "pointer" },
                                title: "Edit",
                                onClick: () => {
                                    setEditIndex(index);
                                    setNameInput(s.name);
                                    setTextInput(s.text);
                                }
                            }, "✏️"),
                            React.createElement("button", {
                                style: { background: "#da373c", color: "white", border: "none", borderRadius: "4px", padding: "6px 8px", cursor: "pointer" },
                                title: "Delete",
                                onClick: () => {
                                    const newS = scripts.filter((_, i) => i !== index);
                                    setScripts(newS);
                                    plugin.scripts = newS;
                                    plugin.saveScripts();
                                    if (editIndex === index) {
                                        setEditIndex(-1);
                                        setNameInput("");
                                        setTextInput("");
                                    } else if (editIndex > index) {
                                        setEditIndex(editIndex - 1);
                                    }
                                }
                            }, "🗑️")
                        ])
                    ]))
                ]),

                // Add/Edit Section
                React.createElement("div", { style: { borderTop: "1px solid var(--background-modifier-accent)", paddingTop: "15px" } }, [
                    React.createElement("div", { style: { color: "var(--header-primary)", fontWeight: "bold", marginBottom: "10px", fontSize: "14px", textTransform: "uppercase" } }, 
                        editIndex !== -1 ? "Edit Template" : "Create New Template"
                    ),
                    React.createElement("input", {
                        value: nameInput,
                        onChange: (e) => setNameInput(e.target.value),
                        placeholder: "Short name (e.g., Greeting)",
                        style: inputStyles
                    }),
                    React.createElement("textarea", {
                        value: textInput,
                        onChange: (e) => setTextInput(e.target.value),
                        placeholder: "Full message text...",
                        style: { ...inputStyles, minHeight: "90px", resize: "vertical" }
                    }),
                    React.createElement("div", { style: { display: "flex", gap: "10px" } }, [
                        React.createElement("button", {
                            style: { background: saveBtnColor, color: "white", border: "none", borderRadius: "4px", padding: "10px", cursor: "pointer", fontWeight: "bold", flexGrow: 1, transition: "0.2s" },
                            onClick: () => {
                                const n = nameInput.trim() || "Untitled";
                                const t = textInput.trim();
                                if (!t) {
                                    BdApi.UI.showToast("Message text is empty!", { type: "warning" });
                                    return;
                                }
                                const newS = [...scripts];
                                if (editIndex !== -1) {
                                    newS[editIndex] = { name: n, text: t };
                                    BdApi.UI.showToast("Template updated!", { type: "success" });
                                } else {
                                    newS.push({ name: n, text: t });
                                    BdApi.UI.showToast("Template added!", { type: "success" });
                                }
                                setScripts(newS);
                                plugin.scripts = newS;
                                plugin.saveScripts();
                                setEditIndex(-1);
                                setNameInput("");
                                setTextInput("");
                            }
                        }, saveBtnText),
                        
                        editIndex !== -1 ? React.createElement("button", {
                            style: { background: "#4e5058", color: "white", border: "none", borderRadius: "4px", padding: "10px", cursor: "pointer", fontWeight: "bold" },
                            onClick: () => {
                                setEditIndex(-1);
                                setNameInput("");
                                setTextInput("");
                            }
                        }, "Cancel") : null
                    ])
                ])
            );
        }

        BdApi.UI.showConfirmationModal(
            "Your Message Templates",
            React.createElement(ScriptsModal),
            {
                confirmText: "Close",
                cancelText: null
            }
        );
    }

    insertText(text) {
        setTimeout(() => {
            const textArea = document.querySelector('[data-slate-editor="true"]');
            if (!textArea) {
                BdApi.UI.showToast("Failed to find input field", { type: "error" });
                return;
            }

            textArea.focus();

            try {
                const ComponentDispatch = BdApi.Webpack.getModule(m => m && m.dispatchToLastSubscribed);
                if (ComponentDispatch) {
                    ComponentDispatch.dispatchToLastSubscribed("INSERT_TEXT", {
                        plainText: text,
                        rawText: text
                    });
                    return; 
                }
            } catch (e) {}

            try {
                const dataTransfer = new DataTransfer();
                dataTransfer.setData('text/plain', text);
                const pasteEvent = new ClipboardEvent('paste', {
                    clipboardData: dataTransfer,
                    bubbles: true,
                    cancelable: true
                });
                textArea.dispatchEvent(pasteEvent);
            } catch (e) {
                document.execCommand("insertText", false, text);
            }
        }, 150);
    }

    saveScripts() {
        BdApi.Data.save("MessageScripts", "scripts", this.scripts);
    }
}