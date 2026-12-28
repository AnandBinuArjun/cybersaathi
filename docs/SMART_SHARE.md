# Android sharing

Share a plain text message or an image into the app. Review and edit the text before analysis. Editing changes the URL and message actions. Cancel, system back or switching away from review clears the pending share. A repeated share starts a new review. No continuous monitoring runs.

Exercise cold and warm launches with 10,000 and 10,001 characters, an empty share, a content URI with revoked access, unsupported MIME types and a second share during review. Oversized text is rejected. The image validator checks declared length when available and examines decoded bounds. Unknown stream lengths have no guaranteed byte ceiling. Process recreation can discard in-memory input. Only share again if you intend to review it.
