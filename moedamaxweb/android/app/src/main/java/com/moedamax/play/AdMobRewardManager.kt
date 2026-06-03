package com.moedamax.play

import android.app.Activity
import android.util.Log
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.OnUserEarnedRewardListener
import com.google.android.gms.ads.rewarded.RewardItem
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore

class AdMobRewardManager(private val activity: Activity) {

    private val TAG = "AdMobRewardManager"
    private var rewardedAd: RewardedAd? = null
    private var isLoading = false

    // Official AdMob Rewarded Ad Unit ID
    private val AD_UNIT_ID = "ca-app-pub-3940256099942544/5224354917"

    init {
        // Initialize Mobile Ads SDK
        MobileAds.initialize(activity) { initializationStatus ->
            Log.d(TAG, "AdMob SDK Initialized. Status: $initializationStatus")
            loadRewardedAd()
        }
    }

    /**
     * Loads a Rewarded Ad.
     */
    fun loadRewardedAd() {
        if (rewardedAd != null || isLoading) return

        isLoading = true
        val adRequest = AdRequest.Builder().build()

        RewardedAd.load(activity, AD_UNIT_ID, adRequest, object : RewardedAdLoadCallback() {
            override fun onAdFailedToLoad(adError: LoadAdError) {
                Log.e(TAG, "Ad failed to load: ${adError.message}")
                rewardedAd = null
                isLoading = false
            }

            override fun onAdLoaded(ad: RewardedAd) {
                Log.d(TAG, "Ad loaded successfully.")
                rewardedAd = ad
                isLoading = false

                // Handle changes to dismissed/failed fullscreen content
                rewardedAd?.fullScreenContentCallback = object : FullScreenContentCallback() {
                    override fun onAdClicked() {
                        Log.d(TAG, "Ad clicked.")
                    }

                    override fun onAdDismissedFullScreenContent() {
                        Log.d(TAG, "Ad was dismissed.")
                        rewardedAd = null
                        // Preload the next ad instantly
                        loadRewardedAd()
                    }

                    override fun onAdFailedToShowFullScreenContent(adError: com.google.android.gms.ads.AdError) {
                        Log.e(TAG, "Ad failed to show: ${adError.message}")
                        rewardedAd = null
                    }

                    override fun onAdImpression() {
                        Log.d(TAG, "Ad recorded impression.")
                    }

                    override fun onAdShowedFullScreenContent() {
                        Log.d(TAG, "Ad showed full screen content.")
                    }
                }
            }
        })
    }

    /**
     * Shows the rewarded ad if it is loaded.
     * @param userId The ID of the user in your Firebase Firestore to credit.
     * @param onComplete Optional callback to communicate with UI or JavaScript WebView.
     */
    fun showRewardedAd(userId: String, onComplete: (Boolean) -> Unit) {
        if (rewardedAd != null) {
            rewardedAd?.show(activity, OnUserEarnedRewardListener { rewardItem ->
                val rewardAmount = rewardItem.amount
                val rewardType = rewardItem.type
                Log.d(TAG, "User earned reward: $rewardAmount $rewardType")
                
                // Trigger Firestore account update
                creditUserCoins(userId, rewardAmount)
                onComplete(true)
            })
        } else {
            Log.d(TAG, "The rewarded ad wasn't loaded yet. Retrying load...")
            loadRewardedAd()
            onComplete(false)
        }
    }

    /**
     * Securely updates the user credit balance on Firebase Firestore using an atomic transaction.
     */
    private fun creditUserCoins(userId: String, coinsToAdd: Int) {
        if (userId.isEmpty()) {
            Log.e(TAG, "Cannot credit coins: User ID is empty.")
            return
        }

        val db = FirebaseFirestore.getInstance()
        val userRef = db.collection("users").document(userId)

        db.runTransaction { transaction ->
            val userSnap = transaction.get(userRef)
            val currentCoins = userSnap.getLong("coinsApproved") ?: 0L
            val currentXp = userSnap.getLong("xp") ?: 0L
            val currentLevel = userSnap.getLong("level") ?: 1L
            
            val newCoins = currentCoins + coinsToAdd
            val newXp = currentXp + 15L
            
            // Handle level up if needed matches web app
            var finalCoins = newCoins
            var finalXp = newXp
            var finalLevel = currentLevel
            val xpNeeded = finalLevel * 100L
            if (finalXp >= xpNeeded) {
                finalXp -= xpNeeded
                finalLevel += 1L
                finalCoins += finalLevel * 55L
            }
            
            // Deterministic transaction ID matching security rules
            val txId = "tx_ad_${userId}_${finalCoins}"
            val txRef = db.collection("transactions").document(txId)
            
            val txMap = hashMapOf(
                "id" to txId,
                "userId" to userId,
                "type" to "earn_ad",
                "amount" to coinsToAdd.toLong(),
                "description" to "Assistiu anúncio em vídeo AdMob Premiado",
                "status" to "completed",
                "date" to java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.US).apply {
                    timeZone = java.util.TimeZone.getTimeZone("UTC")
                }.format(java.util.Date())
            )
            
            transaction.set(txRef, txMap)
            
            // Update the user document
            transaction.update(userRef, mapOf(
                "coinsApproved" to finalCoins,
                "xp" to finalXp,
                "level" to finalLevel
            ))

            // Update global statistics in configuracoes/estatisticas
            val statsRef = db.collection("configuracoes").document("estatisticas")
            transaction.set(
                statsRef,
                mapOf("total_moedas_geradas" to FieldValue.increment(coinsToAdd.toLong())),
                com.google.firebase.firestore.SetOptions.merge()
            )
        }.addOnSuccessListener {
            Log.d(TAG, "AdMob coins transaction processed and user credited successfully via Firestore Transaction.")
        }.addOnFailureListener { exception ->
            Log.e(TAG, "Failed to execute Firestore transaction for AdMob reward: ${exception.localizedMessage}")
        }
    }
}
