package com.cybersaathi.app.core.navigation

/**
 * Typed navigation destinations replacing fragile integer tab indices.
 */
sealed class AppDestination(val route: String) {
    data object Home : AppDestination("home")
    data object ScanMessage : AppDestination("scan_message")
    data object ScanScreenshot : AppDestination("scan_screenshot")
    data object ScanWebsite : AppDestination("scan_website")
    data object ScanQr : AppDestination("scan_qr")
    data object ShareReview : AppDestination("share_review")
    data object Explain : AppDestination("explain")
    data object BeforeYouPay : AppDestination("before_you_pay")
    data object PrivacyCheck : AppDestination("privacy_check")
    data object Emergency : AppDestination("emergency")
    data object IncidentFollowUp : AppDestination("incident_followup")
    data object Assistant : AppDestination("assistant")
    data object Vault : AppDestination("vault")
    data object SecurityCheckup : AppDestination("security_checkup")
    data object OfflineCapabilities : AppDestination("offline_capabilities")
    data object PrivacyDashboard : AppDestination("privacy_dashboard")
    data object Settings : AppDestination("settings")
}
