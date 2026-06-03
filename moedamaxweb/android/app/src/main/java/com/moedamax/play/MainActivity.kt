package com.moedamax.play

import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore

class MainActivity : ComponentActivity() {

    private lateinit var adMobManager: AdMobRewardManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Initialize AdMob Manager for Rewarded Ad lifecycle
        adMobManager = AdMobRewardManager(this)

        setContent {
            val navController = rememberNavController()
            val auth = FirebaseAuth.getInstance()
            val isLoggedIn = auth.currentUser != null

            NavHost(
                navController = navController,
                startDestination = "splash"
            ) {
                // SPLASH SCREEN
                composable("splash") {
                    SplashScreen(
                        isUserLoggedIn = isLoggedIn,
                        onNavigateNext = {
                            if (auth.currentUser != null) {
                                navController.navigate("home") {
                                    popUpTo("splash") { inclusive = true }
                                }
                            } else {
                                navController.navigate("login") {
                                    popUpTo("splash") { inclusive = true }
                                }
                            }
                        }
                    )
                }

                // LOGIN SCREEN
                composable("login") {
                    LoginScreen(
                        onLoginSuccess = {
                            navController.navigate("home") {
                                popUpTo("login") { inclusive = true }
                            }
                        }
                    )
                }

                // HOME SCREEN
                composable("home") {
                    HomeScreen(
                        onNavigateToProfile = {
                            navController.navigate("profile")
                        },
                        onNavigateToWithdraw = {
                            navController.navigate("withdraw")
                        },
                        onShowRewardedAd = {
                            val userId = auth.currentUser?.uid
                            if (userId != null) {
                                adMobManager.showRewardedAd(userId) { success ->
                                    if (success) {
                                        // Update experience points and watched ad counts securely in Firestore
                                        FirebaseHelper.addExperience(15) { ok, level, xp ->
                                            if (ok) {
                                                val db = FirebaseFirestore.getInstance()
                                                db.collection("users").document(userId)
                                                    .update("watchedAdsCount", FieldValue.increment(1))
                                            }
                                        }
                                        Toast.makeText(this@MainActivity, "Anúncio Assistido com Sucesso! Moedas Creditadas.", Toast.LENGTH_SHORT).show()
                                    } else {
                                        Toast.makeText(this@MainActivity, "Erro ao carregar anúncio. Tente novamente em alguns instantes.", Toast.LENGTH_SHORT).show()
                                    }
                                }
                            } else {
                                Toast.makeText(this@MainActivity, "Erro: usuário deslogado.", Toast.LENGTH_SHORT).show()
                            }
                        }
                    )
                }

                // PROFILE SCREEN
                composable("profile") {
                    ProfileScreen(
                        onNavigateBack = {
                            navController.popBackStack()
                        },
                        onLogout = {
                            navController.navigate("login") {
                                popUpTo("home") { inclusive = true }
                            }
                        }
                    )
                }

                // WITHDRAW SCREEN
                composable("withdraw") {
                    WithdrawScreen(
                        onNavigateBack = {
                            navController.popBackStack()
                        }
                    )
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        adMobManager.loadRewardedAd()
    }
}
