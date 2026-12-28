# CyberSaathi extension

Run npm test in this directory with Node 22. Load the generated dist directory as an unpacked Chromium extension or unpack the CyberSaathi-MV3 Actions archive and select the directory containing manifest.json.

Use the toolbar popup and select Inspect this tab. The extension reads the active address on request. It displays the host and structural flags and does not open links. Paste a message to check for English, Malayalam and Manglish phrases. Clear the text or close the popup when finished.

The worker responds only to an inspection request from the popup. The extension requests activeTab and no permanent host permissions. There is no browsing history collection, reputation lookup or web store publication. Test the actual toolbar grant with ordinary HTTPS pages before distribution.
