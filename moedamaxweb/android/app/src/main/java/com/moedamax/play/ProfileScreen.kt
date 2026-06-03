package com.moedamax.play

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.HourglassEmpty
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Query
import java.text.SimpleDateFormat
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfileScreen(
    onNavigateBack: () -> Unit,
    onLogout: () -> Unit
) {
    val context = LocalContext.current
    var currentUser by remember { mutableStateOf<User?>(null) }
    var transactionsList by remember { mutableStateOf<List<CoinsTransaction>>(emptyList()) }
    var isLoadingHistory by remember { mutableStateOf(true) }

    val auth = FirebaseAuth.getInstance()
    val uid = auth.currentUser?.uid

    // Load User Data & listeners
    DisposableEffect(key1 = uid) {
        if (uid == null) {
            onLogout()
            return@DisposableEffect onDispose {}
        }
        
        // Listen to User Profile updates
        val userReg = FirebaseHelper.listenToCurrentUser { updatedUser ->
            currentUser = updatedUser
        }

        // Fetch User and Query Transactions History ordered by descending date
        val db = FirebaseFirestore.getInstance()
        val transReg = db.collection("transactions")
            .whereEqualTo("userId", uid)
            .orderBy("date", Query.Direction.DESCENDING)
            .limit(30)
            .addSnapshotListener { snapshot, err ->
                isLoadingHistory = false
                if (err != null) {
                    // Fallback to simpler query without composite index if index is building
                    db.collection("transactions")
                        .whereEqualTo("userId", uid)
                        .limit(30)
                        .get()
                        .addOnSuccessListener { simpleSnap ->
                            val items = simpleSnap.toObjects(CoinsTransaction::class.java)
                            // Sort locally
                            transactionsList = items.sortedByDescending { it.date }
                        }
                    return@addSnapshotListener
                }
                if (snapshot != null) {
                    val list = snapshot.toObjects(CoinsTransaction::class.java)
                    transactionsList = list
                }
            }

        onDispose {
            userReg?.remove()
            transReg.remove()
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
                title = { Text("Meu Perfil", color = Color.White, fontWeight = FontWeight.Bold) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(imageVector = Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Voltar", tint = Color.White)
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
                // Profile main display card
                item {
                    val user = currentUser ?: User()

                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 8.dp)
                    ) {
                        Column(
                            modifier = Modifier
                                .padding(20.dp)
                                .fillMaxWidth(),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            // Avatar initial badge
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .size(72.dp)
                                    .background(Color(0xFFFACC15), CircleShape)
                            ) {
                                Text(
                                    text = if (user.name.isNotBlank()) user.name.take(1).uppercase() else "P",
                                    fontSize = 28.sp,
                                    fontWeight = FontWeight.Black,
                                    color = Color(0xFF0F172A)
                                )
                            }
                            
                            Spacer(modifier = Modifier.height(12.dp))
                            
                            Text(
                                text = user.name.ifBlank { "Membro Max" },
                                fontSize = 20.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White,
                                textAlign = TextAlign.Center
                            )
                            
                            Text(
                                text = user.email,
                                fontSize = 12.sp,
                                color = Color(0xFF94A3B8),
                                textAlign = TextAlign.Center,
                                modifier = Modifier.padding(top = 4.dp)
                            )

                            Spacer(modifier = Modifier.height(16.dp))
                            HorizontalDivider(color = Color(0x10FFFFFF))
                            Spacer(modifier = Modifier.height(16.dp))

                            // Experience Bar indicators
                            val nextLevelXpNeeded = user.level * 100
                            val xpProgress = (user.xp.toFloat() / nextLevelXpNeeded.toFloat()).coerceIn(0f, 1f)

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(imageVector = Icons.Default.Star, contentDescription = null, tint = Color(0xFFFACC15), modifier = Modifier.size(18.dp))
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text("Nível ${user.level}", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                }
                                Text("${user.xp} / ${nextLevelXpNeeded} XP", color = Color(0xFFFACC15), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }

                            Spacer(modifier = Modifier.height(6.dp))
                            LinearProgressIndicator(
                                progress = { xpProgress },
                                color = Color(0xFFFACC15),
                                trackColor = Color(0xFF334155),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(8.dp)
                                    .background(Color.Transparent, CircleShape)
                            )
                        }
                    }
                }

                // Balance Summary stats row
                item {
                    val user = currentUser ?: User()

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        ProfileStatItem(
                            title = "Ganhos Totais",
                            value = "${user.coinsApproved + user.coinsPending}",
                            icon = Icons.Default.MonetizationOn,
                            color = Color(0xFF22C55E),
                            modifier = Modifier.weight(1f)
                        )
                        ProfileStatItem(
                            title = "Amigos Convidados",
                            value = "${user.referralCount}",
                            icon = Icons.Default.Star,
                            color = Color(0xFF38BDF8),
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                // Transactions history label
                item {
                    Text(
                        "HISTÓRICO DE TRANSPOSIÇÕES",
                        color = Color(0xFF64748B),
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        modifier = Modifier.padding(top = 8.dp)
                    )
                }

                if (isLoadingHistory) {
                    item {
                        Box(modifier = Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(color = Color(0xFFFACC15))
                        }
                    }
                } else if (transactionsList.isEmpty()) {
                    item {
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                "Nenhuma transação efetuada ainda. Comece a assistir anúncios para ganhar moedas!",
                                color = Color(0xFF94A3B8),
                                fontSize = 13.sp,
                                textAlign = TextAlign.Center,
                                modifier = Modifier.padding(24.dp)
                            )
                        }
                    }
                } else {
                    items(transactionsList) { tx ->
                        TransactionRowItem(tx)
                    }
                }

                // Sign Out logoff button
                item {
                    Spacer(modifier = Modifier.height(16.dp))
                    Button(
                        onClick = {
                            auth.signOut()
                            Toast.makeText(context, "Sessão encerrada com sucesso", Toast.LENGTH_SHORT).show()
                            onLogout()
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFEF4444)),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Sair da Conta", color = Color.White, fontWeight = FontWeight.Bold)
                    }
                    Spacer(modifier = Modifier.height(24.dp))
                }
            }
        }
    }
}

@Composable
fun ProfileStatItem(
    title: String,
    value: String,
    icon: ImageVector,
    color: Color,
    modifier: Modifier = Modifier
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
        shape = RoundedCornerShape(12.dp),
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Icon(imageVector = icon, contentDescription = null, tint = color, modifier = Modifier.size(24.dp))
            Spacer(modifier = Modifier.height(8.dp))
            Text(value, color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Black)
            Text(title, color = Color(0xFF94A3B8), fontSize = 11.sp)
        }
    }
}

@Composable
fun TransactionRowItem(tx: CoinsTransaction) {
    val dateParsed = try {
        val originalFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
        val date = originalFormat.parse(tx.date)
        SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.getDefault()).format(date!!)
    } catch (e: Exception) {
        tx.date
    }

    val isAddition = tx.type.startsWith("earn")
    val symbol = if (isAddition) "+" else "-"
    val coinsColor = if (isAddition) Color(0xFF22C55E) else Color(0xFFEF4444)

    Card(
        colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B).copy(alpha = 0.6f)),
        shape = RoundedCornerShape(10.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier
                .padding(14.dp)
                .fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = tx.description,
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp
                )
                Text(
                    text = dateParsed,
                    color = Color(0xFF64748B),
                    fontSize = 11.sp,
                    modifier = Modifier.padding(top = 2.dp)
                )
                
                // Show status if pending or rejected (withdrawals)
                if (tx.status != "completed") {
                    val statusText = if (tx.status == "pending") "Pendente de Aprovação" else "Recusado"
                    val statusColor = if (tx.status == "pending") Color(0xFFFACC15) else Color(0xFFEF4444)
                    val statusIcon = if (tx.status == "pending") Icons.Default.HourglassEmpty else Icons.Default.Block
                    
                    Row(
                        modifier = Modifier.padding(top = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(imageVector = statusIcon, contentDescription = null, tint = statusColor, modifier = Modifier.size(12.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(statusText, color = statusColor, fontSize = 10.sp, fontWeight = FontWeight.Medium)
                    }
                }
            }
            
            Spacer(modifier = Modifier.width(12.dp))
            
            Text(
                text = "$symbol${tx.amount} Co",
                color = coinsColor,
                fontWeight = FontWeight.Black,
                fontSize = 15.sp,
                textAlign = TextAlign.End
            )
        }
    }
}
