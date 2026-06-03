package com.moedamax.play

import android.util.Log
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/**
 * Data model for the user matches Web App schema exactly to preserve compatibility
 */
data class User(
    val id: String = "",
    val name: String = "",
    val username: String? = null,
    val email: String = "",
    val phone: String? = null,
    val city: String? = null,
    val createdAt: String = "",
    val level: Int = 1,
    val xp: Int = 0,
    val coinsApproved: Int = 0,
    val coinsPending: Int = 0,
    val streak: Int = 0,
    val lastCheckIn: String? = null,
    val status: String = "active",
    val isVip: Boolean = false,
    val completedQuests: List<String> = emptyList(),
    val referralCode: String? = null,
    val referredBy: String? = null,
    val referralCount: Int = 0,
    val watchedAdsCount: Int = 0
) {
    // Map conversion for firestore mapping on old Android versions
    fun toMap(): Map<String, Any?> {
        return mapOf(
            "id" to id,
            "name" to name,
            "username" to username,
            "email" to email,
            "phone" to phone,
            "city" to city,
            "createdAt" to createdAt,
            "level" to level,
            "xp" to xp,
            "coinsApproved" to coinsApproved,
            "coinsPending" to coinsPending,
            "streak" to streak,
            "lastCheckIn" to lastCheckIn,
            "status" to status,
            "isVip" to isVip,
            "completedQuests" to completedQuests,
            "referralCode" to referralCode,
            "referredBy" to referredBy,
            "referralCount" to referralCount,
            "watchedAdsCount" to watchedAdsCount
        )
    }
}

/**
 * Data model for Coins transaction
 */
data class CoinsTransaction(
    val id: String = "",
    val userId: String = "",
    val type: String = "", // "earn_ad", "earn_checkin", "earn_invite", "withdraw_pix", "withdraw_paypal"
    val amount: Int = 0,
    val description: String = "",
    val status: String = "pending", // "pending", "completed", "rejected"
    val date: String = "",
    val pixKey: String? = null,
    val payPalEmail: String? = null,
    val accountName: String? = null
) {
    fun toMap(): Map<String, Any?> {
        return mapOf(
            "id" to id,
            "userId" to userId,
            "type" to type,
            "amount" to amount,
            "description" to description,
            "status" to status,
            "date" to date,
            "pixKey" to pixKey,
            "payPalEmail" to payPalEmail,
            "accountName" to accountName
        )
    }
}

object FirebaseHelper {

    private const val TAG = "FirebaseHelper"
    private val db get() = FirebaseFirestore.getInstance()
    private val auth get() = FirebaseAuth.getInstance()

    val currentUserId: String?
        get() = auth.currentUser?.uid

    /**
     * Helper to format dates to standard UTC ISO 8601
     */
    fun getFormattedDate(): String {
        return SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }.format(Date())
    }

    /**
     * Helper to get local date string yyyy-MM-DD
     */
    fun getLocalDateString(): String {
        return SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(Date())
    }

    /**
     * Creates or registers a new user document in Firestore on auth registration.
     */
    fun registerUserInFirestore(
        uid: String,
        name: String,
        email: String,
        onComplete: (Boolean, String?) -> Unit
    ) {
        val referralCode = "MM" + (100000 + (Math.random() * 900000).toInt()).toString()
        val defaultUser = User(
            id = uid,
            name = name,
            email = email,
            createdAt = getFormattedDate(),
            referralCode = referralCode
        )

        db.collection("users").document(uid)
            .set(defaultUser.toMap(), SetOptions.merge())
            .addOnSuccessListener {
                Log.d(TAG, "Registrado com sucesso no Firestore")
                onComplete(true, null)
            }
            .addOnFailureListener { e ->
                Log.e(TAG, "Erro registrar db", e)
                onComplete(false, e.localizedMessage)
            }
    }

    /**
     * Listens in real time to the current user document
     */
    fun listenToCurrentUser(
        onUpdate: (User?) -> Unit
    ): com.google.firebase.firestore.ListenerRegistration? {
        val uid = currentUserId ?: return null
        return db.collection("users").document(uid)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    Log.e(TAG, "Erro ao ouvir dados do usuário", error)
                    onUpdate(null)
                    return@addSnapshotListener
                }
                if (snapshot != null && snapshot.exists()) {
                    val user = snapshot.toObject(User::class.java)
                    onUpdate(user)
                } else {
                    onUpdate(null)
                }
            }
    }

    /**
     * Fetches user balance and profile information once
     */
    fun fetchUserData(userId: String, onResult: (User?, String?) -> Unit) {
        db.collection("users").document(userId).get()
            .addOnSuccessListener { document ->
                if (document != null && document.exists()) {
                    val user = document.toObject(User::class.java)
                    onResult(user, null)
                } else {
                    onResult(null, "Documento do usuário não encontrado.")
                }
            }
            .addOnFailureListener { e ->
                onResult(null, e.localizedMessage)
            }
    }

    /**
     * Executa o Check-in Diário premiado.
     * Segue a exata lógica e limites do App Web para manter consistência e segurança.
     */
    fun submitDailyCheckIn(onComplete: (Boolean, String, Int) -> Unit) {
        val userId = currentUserId
        if (userId == null) {
            onComplete(false, "Usuário não conectado.", 0)
            return
        }

        val userRef = db.collection("users").document(userId)

        db.runTransaction { transaction ->
            val snapshot = transaction.get(userRef)
            if (!snapshot.exists()) throw Exception("Usuário inexistente.")

            val user = snapshot.toObject(User::class.java) ?: throw Exception("Formato inválido.")

            if (user.status == "blocked") throw Exception("Sua conta está suspensa.")

            val todayStr = getLocalDateString()
            if (user.lastCheckIn == todayStr) {
                throw Exception("Você já retirou a sua recompensa diária hoje. Volte amanhã!")
            }

            // Calcular streak (oficial de 5 dias do App)
            var currentStreak = user.streak
            val yesterday = Date(System.currentTimeMillis() - 24 * 60 * 60 * 1000)
            val yesterdayStr = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(yesterday)

            if (user.lastCheckIn != null && user.lastCheckIn != yesterdayStr) {
                currentStreak = 0
            }
            if (currentStreak >= 5) {
                currentStreak = 0
            }

            val nextStreak = currentStreak + 1
            var reward = 10 // Recompensa padrão MoedaMaxPlay
            if (nextStreak == 5) {
                reward += 50 // Bônus do Dia 5
            }

            val updatedCoins = user.coinsApproved + reward

            // Registrar transação do check-in
            val txId = "tx_checkin_${userId}_${updatedCoins}"
            val txRef = db.collection("transactions").document(txId)
            val tx = CoinsTransaction(
                id = txId,
                userId = userId,
                type = "earn_checkin",
                amount = reward,
                description = "Check-in Diário - Dia $nextStreak",
                status = "completed",
                date = getFormattedDate()
            )

            transaction.set(txRef, tx.toMap())

            // Atualizar os campos do usuário
            transaction.update(
                userRef, mapOf(
                    "coinsApproved" to updatedCoins,
                    "streak" to nextStreak,
                    "lastCheckIn" to todayStr
                )
            )

            // Atualizar moedas globais
            val statsRef = db.collection("configuracoes").document("estatisticas")
            transaction.set(
                statsRef,
                mapOf("total_moedas_geradas" to FieldValue.increment(reward.toLong())),
                SetOptions.merge()
            )

            reward // Retornar a recompensa ganha
        }.addOnSuccessListener { rewardEarned ->
            onComplete(true, "Check-in realizado! Você ganhou $rewardEarned Moedas.", rewardEarned)
        }.addOnFailureListener { e ->
            onComplete(false, e.message ?: "Erro desconhecido.", 0)
        }
    }

    /**
     * Registra um pedido de saque via PIX ou PayPal.
     * Desconta as moedas pendentes/aprovadas de forma segura e atômica.
     */
    fun requestWithdrawal(
        type: String, // "withdraw_pix" ou "withdraw_paypal"
        amount: Int, // Quantidade de moedas a sacar
        pixKey: String?,
        payPalEmail: String?,
        accountName: String,
        onComplete: (Boolean, String) -> Unit
    ) {
        val userId = currentUserId
        if (userId == null) {
            onComplete(false, "Usuário não conectado.")
            return
        }

        // Validação anti-fraude básica
        if (amount < 2000) { // Limite mínimo de 2.000 moedas (R$ 10,00)
            onComplete(false, "O valor mínimo para resgate é de 2.000 Moedas.")
            return
        }

        if (type == "withdraw_pix" && pixKey.isNullOrBlank()) {
            onComplete(false, "Por favor, preencha a sua Chave PIX.")
            return
        }

        if (type == "withdraw_paypal" && payPalEmail.isNullOrBlank()) {
            onComplete(false, "Por favor, preencha o seu e-mail do PayPal.")
            return
        }

        if (accountName.isBlank()) {
            onComplete(false, "Por favor, indique o nome do titular da conta.")
            return
        }

        val userRef = db.collection("users").document(userId)

        db.runTransaction { transaction ->
            val snapshot = transaction.get(userRef)
            if (!snapshot.exists()) throw Exception("Usuário não cadastrado.")

            val user = snapshot.toObject(User::class.java) ?: throw Exception("Usuário inválido.")

            if (user.status == "blocked") throw Exception("Sua conta está suspensa para análise de comportamento.")

            if (user.coinsApproved < amount) {
                throw Exception("Saldo insuficiente! Você possui apenas ${user.coinsApproved} moedas aprovadas.")
            }

            // Realizar débito seguro
            val newCoins = user.coinsApproved - amount
            val newPending = user.coinsPending + amount

            // Registrar transação de Saque Pendente
            val txId = "tx_withdraw_${userId}_${System.currentTimeMillis()}"
            val txRef = db.collection("transactions").document(txId)
            val tx = CoinsTransaction(
                id = txId,
                userId = userId,
                type = type,
                amount = amount,
                description = if (type == "withdraw_pix") "Saque Solicitado via PIX" else "Saque Solicitado via PayPal",
                status = "pending",
                date = getFormattedDate(),
                pixKey = pixKey,
                payPalEmail = payPalEmail,
                accountName = accountName
            )

            transaction.set(txRef, tx.toMap())

            // Atualizar o saldo do usuário
            transaction.update(
                userRef, mapOf(
                    "coinsApproved" to newCoins,
                    "coinsPending" to newPending
                )
            )
        }.addOnSuccessListener {
            onComplete(true, "Pedido enviado com sucesso! Aguarde até 3 dias úteis para o processamento.")
        }.addOnFailureListener { e ->
            onComplete(false, e.message ?: "Falha ao processar débito. Tente novamente.")
        }
    }

    /**
     * Resgata código de indicação / convite de amigos
     */
    fun claimInviteCode(inviteCode: String, onComplete: (Boolean, String) -> Unit) {
        val userId = currentUserId
        if (userId == null) {
            onComplete(false, "Usuário não conectado.")
            return
        }

        if (inviteCode.isBlank()) {
            onComplete(false, "Digite o código de convite.")
            return
        }

        val usersColl = db.collection("users")
        val userRef = usersColl.document(userId)

        // Buscar qual usuário é o dono deste código
        usersColl.whereEqualTo("referralCode", inviteCode).get()
            .addOnSuccessListener { query ->
                if (query.isEmpty) {
                    onComplete(false, "Código de indicação inválido ou expirado.")
                    return@addOnSuccessListener
                }

                val inviterDoc = query.documents[0]
                val inviterId = inviterDoc.id

                if (inviterId == userId) {
                    onComplete(false, "Você não pode indicar a si mesmo!")
                    return@addOnSuccessListener
                }

                db.runTransaction { transaction ->
                    val userSnap = transaction.get(userRef)
                    val currentUserModel = userSnap.toObject(User::class.java) ?: throw Exception("Erro usuário.")

                    if (currentUserModel.referredBy != null) {
                        throw Exception("Você já resgatou um código de convite.")
                    }

                    // Dar moedas para o convidado (+100 moedas)
                    val updatedUserCoins = currentUserModel.coinsApproved + 100

                    // Dar moedas para quem indicou (+200 moedas)
                    val inviterCoins = (inviterDoc.getLong("coinsApproved") ?: 0L) + 200L
                    val inviterCount = (inviterDoc.getLong("referralCount") ?: 0L) + 1L

                    // Registrar transação do convidado
                    val txGuestId = "tx_invite_guest_${userId}_$updatedUserCoins"
                    val txGuestRef = db.collection("transactions").document(txGuestId)
                    val txGuest = CoinsTransaction(
                        id = txGuestId,
                        userId = userId,
                        type = "earn_invite",
                        amount = 100,
                        description = "Recompensa de Convite Usado (+100 Co)",
                        status = "completed",
                        date = getFormattedDate()
                    )
                    transaction.set(txGuestRef, txGuest.toMap())

                    // Registrar transação de quem convidou
                    val txHostId = "tx_invite_host_${inviterId}_$inviterCoins"
                    val txHostRef = db.collection("transactions").document(txHostId)
                    val txHost = CoinsTransaction(
                        id = txHostId,
                        userId = inviterId,
                        type = "earn_invite",
                        amount = 200,
                        description = "Indicação Bem Sucedida: Usuário ${currentUserModel.name}",
                        status = "completed",
                        date = getFormattedDate()
                    )
                    transaction.set(txHostRef, txHost.toMap())

                    // Atualizar convidado
                    transaction.update(
                        userRef, mapOf(
                            "coinsApproved" to updatedUserCoins,
                            "referredBy" to inviteCode
                        )
                    )

                    // Atualizar convidador
                    transaction.update(
                        inviterDoc.reference, mapOf(
                            "coinsApproved" to inviterCoins,
                            "referralCount" to inviterCount
                        )
                    )

                    // Atualizar estatísticas de moedas globais
                    val statsRef = db.collection("configuracoes").document("estatisticas")
                    transaction.set(
                        statsRef,
                        mapOf("total_moedas_geradas" to FieldValue.increment(300L)),
                        SetOptions.merge()
                    )

                }.addOnSuccessListener {
                    onComplete(true, "Código resgatado! Você ganhou +100 Moedas e seu amigo ganhou +200 Moedas.")
                }.addOnFailureListener { e ->
                    onComplete(false, e.message ?: "Erro ao resgatar convite.")
                }
            }
            .addOnFailureListener { e ->
                onComplete(false, "Erro ao validar código: ${e.localizedMessage}")
            }
    }

    /**
     * Updates XP and handles leveling up
     */
    fun addExperience(amount: Int, onComplete: (Boolean, Int, Int) -> Unit) {
        val userId = currentUserId ?: return
        val userRef = db.collection("users").document(userId)

        db.runTransaction { transaction ->
            val snap = transaction.get(userRef)
            val user = snap.toObject(User::class.java) ?: throw Exception("Erro")

            var finalXp = user.xp + amount
            var finalLevel = user.level
            var addedCoins = 0

            var xpNeeded = finalLevel * 100
            while (finalXp >= xpNeeded) {
                finalXp -= xpNeeded
                finalLevel += 1
                addedCoins += finalLevel * 55 // Level up bonus coins
                xpNeeded = finalLevel * 100
            }

            val finalCoins = user.coinsApproved + addedCoins

            val updates = mutableMapOf<String, Any>(
                "xp" to finalXp,
                "level" to finalLevel
            )
            if (addedCoins > 0) {
                updates["coinsApproved"] = finalCoins
                // Add transaction for level up
                val txId = "tx_lvlup_${userId}_${System.currentTimeMillis()}"
                val txRef = db.collection("transactions").document(txId)
                val tx = CoinsTransaction(
                    id = txId,
                    userId = userId,
                    type = "earn_level",
                    amount = addedCoins,
                    description = "Bônus de Level Up! Subiu para o nível $finalLevel",
                    status = "completed",
                    date = getFormattedDate()
                )
                transaction.set(txRef, tx.toMap())
            }

            transaction.update(userRef, updates)
            Pair(finalLevel, finalXp)
        }.addOnSuccessListener { result ->
            onComplete(true, result.first, result.second)
        }.addOnFailureListener {
            onComplete(false, 0, 0)
        }
    }
}
