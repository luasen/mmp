package com.moedamax.play

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.People
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Wallet
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.firebase.auth.FirebaseAuth

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    onNavigateToProfile: () -> Unit,
    onNavigateToWithdraw: () -> Unit,
    onShowRewardedAd: () -> Unit
) {
    val context = LocalContext.current
    var currentUser by remember { mutableStateOf<User?>(null) }
    var showInviteDialog by remember { mutableStateOf(false) }
    var inviteCodeInput by remember { mutableStateOf("") }
    var isCheckingIn by remember { mutableStateOf(false) }

    // Start Firebase Realtime listener automatically
    DisposableEffect(key1 = true) {
        val registration = FirebaseHelper.listenToCurrentUser { updatedUser ->
            currentUser = updatedUser
        }
        onDispose {
            registration?.remove()
        }
    }

    val gradient = Brush.verticalGradient(
        colors = listOf(
            Color(0xFF0F172A),
            Color(0xFF020617)
        )
    )

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        "Moeda Max Play",
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 20.sp
                    )
                },
                actions = {
                    IconButton(onClick = onNavigateToProfile) {
                        Icon(
                            imageVector = Icons.Default.AccountCircle,
                            contentDescription = "Perfil",
                            tint = Color(0xFFFACC15),
                            modifier = Modifier.size(28.dp)
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color(0xFF1E293B))
            )
        },
        containerColor = Color.Transparent
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(gradient)
                .padding(paddingValues)
        ) {
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 20.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
                contentPadding = PaddingValues(vertical = 16.dp)
            ) {
                // Welcoming and level badge
                item {
                    val user = currentUser
                    if (user != null) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column {
                                Text(
                                    "Olá, ${user.name.split(" ")[0]}! 🎉",
                                    color = Color.White,
                                    fontSize = 22.sp,
                                    fontWeight = FontWeight.Bold
                                )
                                Text(
                                    "Pronto para as tarefas de hoje?",
                                    color = Color(0xFF94A3B8),
                                    fontSize = 14.sp
                                )
                            }
                            
                            // LEVEL BAGDE
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier
                                    .background(Color(0xFF1E293B), RoundedCornerShape(20.dp))
                                    .padding(horizontal = 12.dp, vertical = 6.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Star,
                                    contentDescription = null,
                                    tint = Color(0xFFFACC15),
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(
                                    "Nível ${user.level}",
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp
                                )
                            }
                        }
                    } else {
                        // Skeleton Row
                        Text("Carregando sua conta...", color = Color.White)
                    }
                }

                // Balance summary card
                item {
                    val user = currentUser ?: User()

                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(20.dp)) {
                            Text(
                                "SEU SALDO TOTAL",
                                fontSize = 11.sp,
                                color = Color(0xFF94A3B8),
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(bottom = 4.dp)
                            )
                            Row(
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    imageVector = Icons.Default.MonetizationOn,
                                    contentDescription = "Moedas",
                                    tint = Color(0xFFFACC15),
                                    modifier = Modifier.size(28.dp)
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    "${user.coinsApproved}",
                                    fontSize = 32.sp,
                                    fontWeight = FontWeight.Black,
                                    color = Color.White
                                )
                                Text(
                                    " Moedas",
                                    fontSize = 16.sp,
                                    color = Color(0xFFFACC15),
                                    modifier = Modifier.padding(top = 8.dp)
                                )
                            }
                            
                            Spacer(modifier = Modifier.height(12.dp))
                            HorizontalDivider(color = Color(0x10FFFFFF))
                            Spacer(modifier = Modifier.height(12.dp))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column {
                                    Text("Em Análise (Pendentes)", color = Color(0xFF94A3B8), fontSize = 11.sp)
                                    Text("${user.coinsPending} Moedas", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                }
                                Column(horizontalAlignment = Alignment.End) {
                                    Text("Rendimento Estimado", color = Color(0xFF94A3B8), fontSize = 11.sp)
                                    // 2.000 moedas = R$10.00 -> 1 coin = R$0.005
                                    val money = user.coinsApproved * 0.005
                                    Text(String.format("R$ %.2f", money), color = Color(0xFF22C55E), fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                }
                            }
                        }
                    }
                }

                // Daily checkin widget space
                item {
                    val user = currentUser ?: User()
                    val hasDoneCheckInToday = user.lastCheckIn == FirebaseHelper.getLocalDateString()

                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF0F172A)),
                        shape = RoundedCornerShape(14.dp),
                        border = CardDefaults.outlinedCardBorder().copy(
                            brush = Brush.horizontalGradient(
                                colors = listOf(Color(0xFFFACC15).copy(alpha = 0.3f), Color.Transparent)
                            ),
                            width = 1.dp
                        ),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column {
                                    Text("Check-In Consecutivo", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                    Text("Dia ${user.streak} de 5", color = Color(0xFF94A3B8), fontSize = 12.sp)
                                }
                                
                                Button(
                                    onClick = {
                                        if (hasDoneCheckInToday) return@Button
                                        isCheckingIn = true
                                        FirebaseHelper.submitDailyCheckIn { success, msg, _ ->
                                            isCheckingIn = false
                                            Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
                                        }
                                    },
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = if (hasDoneCheckInToday) Color(0xFF22C55E).copy(alpha = 0.2f) else Color(0xFFEAB308),
                                        disabledContainerColor = Color(0xFF22C55E).copy(alpha = 0.2f)
                                    ),
                                    shape = RoundedCornerShape(8.dp),
                                    enabled = !hasDoneCheckInToday && !isCheckingIn
                                ) {
                                    if (isCheckingIn) {
                                        CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(16.dp), strokeWidth = 2.dp)
                                    } else {
                                        Text(
                                            if (hasDoneCheckInToday) "Marcado ✓" else "Fazer Check-In",
                                            color = if (hasDoneCheckInToday) Color(0xFF22C55E) else Color(0xFF0F172A),
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 12.sp
                                        )
                                    }
                                }
                            }
                            
                            Spacer(modifier = Modifier.height(12.dp))
                            
                            // Visual days blocks
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                val currentStreakDay = user.streak
                                for (day in 1..5) {
                                    val isActive = day <= currentStreakDay
                                    val isBonus = day == 5
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(44.dp)
                                            .background(
                                                color = if (isActive) Color(0xFFEAB308) else Color(0xFF1E293B),
                                                shape = RoundedCornerShape(8.dp)
                                            ),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                            Text(
                                                "D$day",
                                                color = if (isActive) Color(0xFF0F172A) else Color(0xFF64748B),
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.Bold
                                            )
                                            Text(
                                                if (isBonus) "+50" else "+10",
                                                color = if (isActive) Color(0xFF0F172A) else Color(0xFFFACC15),
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.Bold
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // Daily goal section
                item {
                    val user = currentUser ?: User()
                    // Goal is watching 10 ads (each gives 15 XP + coins)
                    val progressCount = user.watchedAdsCount.coerceAtMost(10)
                    val progressPercent = progressCount / 10f

                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("Meta Diária: Assistir Vídeos", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                Text("$progressCount / 10", color = Color(0xFFFACC15), fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            LinearProgressIndicator(
                                progress = { progressPercent },
                                color = Color(0xFFFACC15),
                                trackColor = Color(0xFF334155),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(10.dp)
                                    .background(Color.Transparent, CircleShape)
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                "Ganhe moedas assistindo e multiplique suas conquistas!",
                                fontSize = 11.sp,
                                color = Color(0xFF94A3B8)
                            )
                        }
                    }
                }

                // Task grid section headers
                item {
                    Text(
                        "TAREFAS DE GANHOS",
                        color = Color(0xFF64748B),
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        modifier = Modifier.padding(top = 8.dp, bottom = 4.dp)
                    )
                }

                // List of interactive Tasks (AdMob display triggers)
                item {
                    TaskButton(
                        title = "Assistir Vídeo Premiado AdMob",
                        subtitle = "Ganhe de +15 a +50 Moedas na Hora!",
                        bonusText = "Ilimitado",
                        icon = Icons.Default.PlayArrow,
                        accentColor = Color(0xFFFACC15),
                        onClick = onShowRewardedAd
                    )
                }

                item {
                    TaskButton(
                        title = "Convidar Amigos via Código",
                        subtitle = "Ganhe +200 Moedas por indicação ativa!",
                        bonusText = "Dobro",
                        icon = Icons.Default.People,
                        accentColor = Color(0xFF38BDF8),
                        onClick = { showInviteDialog = true }
                    )
                }

                item {
                    TaskButton(
                        title = "Efetuar Saque na Conta",
                        subtitle = "Resgate seu saldo via PIX ou PayPal!",
                        bonusText = "Rápido",
                        icon = Icons.Default.Wallet,
                        accentColor = Color(0xFF34D399),
                        onClick = onNavigateToWithdraw
                    )
                }
            }

            // Code entry dialog matching web app invite function
            if (showInviteDialog) {
                var isClaiming by remember { mutableStateOf(false) }
                AlertDialog(
                    onDismissRequest = { if (!isClaiming) showInviteDialog = false },
                    containerColor = Color(0xFF1E293B),
                    title = {
                        Text("Regatar Código de Convite", color = Color.White, fontWeight = FontWeight.Bold)
                    },
                    text = {
                        Column {
                            val user = currentUser ?: User()
                            Text(
                                "Seu Código de Indicação: ${user.referralCode ?: "Carregando..."}",
                                color = Color(0xFF38BDF8),
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(bottom = 12.dp)
                            )
                            Text(
                                "Compartilhe seu código com um amigo. Ele ganhará +100 Moedas e você ganhará +200 Moedas assim que ele resgatar!",
                                color = Color(0xFF94A3B8),
                                fontSize = 12.sp,
                                modifier = Modifier.padding(bottom = 16.dp)
                            )
                            
                            OutlinedTextField(
                                value = inviteCodeInput,
                                onValueChange = { inviteCodeInput = it.uppercase() },
                                label = { Text("Código do Amigo", color = Color(0xFF94A3B8)) },
                                singleLine = true,
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedBorderColor = Color(0xFFFACC15),
                                    unfocusedBorderColor = Color(0x33FFFFFF),
                                    focusedTextColor = Color.White,
                                    unfocusedTextColor = Color.White
                                ),
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    },
                    confirmButton = {
                        Button(
                            onClick = {
                                if (inviteCodeInput.isBlank()) return@Button
                                isClaiming = true
                                FirebaseHelper.claimInviteCode(inviteCodeInput) { success, msg ->
                                    isClaiming = false
                                    Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
                                    if (success) {
                                        showInviteDialog = false
                                        inviteCodeInput = ""
                                    }
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFACC15)),
                            enabled = inviteCodeInput.isNotBlank() && !isClaiming
                        ) {
                            if (isClaiming) {
                                CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(16.dp), strokeWidth = 2.dp)
                            } else {
                                Text("Resgatar", color = Color(0xFF0F172A), fontWeight = FontWeight.Bold)
                            }
                        }
                    },
                    dismissButton = {
                        TextButton(
                            onClick = { showInviteDialog = false },
                            enabled = !isClaiming
                        ) {
                            Text("Fechar", color = Color(0xFF94A3B8))
                        }
                    }
                )
            }
        }
    }
}

@Composable
fun TaskButton(
    title: String,
    subtitle: String,
    bonusText: String,
    icon: ImageVector,
    accentColor: Color,
    onClick: () -> Unit
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
        shape = RoundedCornerShape(12.dp),
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() }
    ) {
        Row(
            modifier = Modifier
                .padding(16.dp)
                .fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
            ) {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .background(accentColor.copy(alpha = 0.15f), CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = accentColor,
                        modifier = Modifier.size(24.dp)
                    )
                }
                Spacer(modifier = Modifier.width(16.dp))
                Column {
                    Text(
                        title,
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp
                    )
                    Text(
                        subtitle,
                        color = Color(0xFF94A3B8),
                        fontSize = 11.sp
                    )
                }
            }
            Spacer(modifier = Modifier.width(8.dp))
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = accentColor.copy(alpha = 0.2f),
                modifier = Modifier.padding(start = 4.dp)
            ) {
                Text(
                    bonusText,
                    color = accentColor,
                    fontWeight = FontWeight.Black,
                    fontSize = 10.sp,
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                )
            }
        }
    }
}
