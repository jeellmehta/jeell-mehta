/* ==========================================================================
   Cloud Sync Configuration (Firebase Realtime Database)
   --------------------------------------------------------------------------
   To sync deletions, additions, sections, and passwords across ALL devices:
   1. Create a free Firebase project at https://console.firebase.google.com
   2. Open Build -> Realtime Database -> Create Database (Test mode)
   3. Copy your Database URL (e.g. "https://your-app-default-rtdb.firebaseio.com")
   4. Paste it into firebaseDbUrl below and redeploy/upload this file.
   ========================================================================== */
window.PERSONAL_LINKS_SYNC_CONFIG = {
  firebaseDbUrl: "https://jeell-mehtaa-default-rtdb.firebaseio.com",
  rootPath: "personal-links-v1",
};
