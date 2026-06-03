package com.moedamax.play

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.Security
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WithdrawScreen(
    onNavigateBack: () -> Unit
) {
    val context = LocalContext.current
    var currentUser by remember { mutableStateOf<User?>(null) }
    var isPixSelected by remember { mutableStateOf(true) } // true for PIX, false for PayPal

    // Form states
    var pixKey by remember { mutableStateOf("") }
    var payPalEmail by remember { mutableStateOf("") }
    var accountName by remember { mutableStateOf("") }
    var coinsInput by remember { mutableStateOf("") }
    var isLoading by remember { mutableStateOf(false) }

    // Start profile listeners
    DisposableEffect(key1 = true) {
        val reg = FirebaseHelper.listenToCurrentUser { user ->
            currentUser = user
            if (user != null && accountName.isEmpty()) {
                accountName = user.name
            }
        }
        onDispose { reg?.remove() }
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
                title = { Text("Solicitar Saque", color = Color.White, fontWeight = FontWeight.Bold) },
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
                // Warning note on verification and security (anti-fraude)
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF1B2A4A)),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(imageVector = Icons.Default.Security, contentDescription = null, tint = Color(0xFF38BDF8), modifier = Modifier.size(28.dp))
                            Spacer(modifier = Modifier.width(12.dp))
                            Column {
                                Text("Verificação Anti-Fraude Ativa", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                Text(
                                    "Todas as transações são auditadas eletronicamente. Tentativas de fraude resultarão em banimento permanente.",
                                    color = Color(0xFF94A3B8),
                                    fontSize = 11.sp
                                )
                            }
                        }
                    }
                }

                // Balance summary converter block
                item {
                    val user = currentUser ?: User()
                    val cashRepresent = user.coinsApproved * 0.005

                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(20.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text("SEU SALDO DISPONÍVEL", fontSize = 11.sp, color = Color(0xFF94A3B8), fontWeight = FontWeight.Bold)
                            Spacer(modifier = Modifier.height(4.dp))
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(imageVector = Icons.Default.MonetizationOn, contentDescription = null, tint = Color(0xFFFACC15), modifier = Modifier.size(24.dp))
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("${user.coinsApproved} Moedas", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Black)
                            }
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                String.format("Equivalente a R$ %.2f", cashRepresent),
                                color = Color(0xFF22C55E),
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp
                            )
                        }
                    }
                }

                // Select payout method tabs
                item {
                    Text("MÉTODO DE RESGATE", color = Color(0xFF64748B), fontWeight = FontWeight.Bold, fontSize = 12.sp)
                    Spacer(modifier = Modifier.height(6.dp))
                    
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        MethodTabButton(
                            title = "PIX",
                            isSelected = isPixSelected,
                            onClick = { isPixSelected = true },
                            modifier = Modifier.weight(1f)
                        )
                        MethodTabButton(
                            title = "PayPal",
                            isSelected = !isPixSelected,
                            onClick = { isPixSelected = false },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                // Main Form Inputs
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            
                            // 1. Payee Method specific field
                            if (isPixSelected) {
                                Text("Chave PIX (CPF, Celular, E-mail ou Aleatória):", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Medium, modifier = Modifier.padding(bottom = 6.dp))
                                OutlinedTextField(
                                    value = pixKey,
                                    onValueChange = { pixKey = it },
                                    placeholder = { Text("Insira sua chave PIX", color = Color(0xFF64748B)) },
                                    singleLine = true,
                                    colors = OutlinedTextFieldDefaults.colors(
                                        focusedBorderColor = Color(0xFFFACC15),
                                        unfocusedBorderColor = Color(0x20FFFFFF),
                                        focusedTextColor = Color.White,
                                        unfocusedTextColor = Color.White
                                    ),
                                    modifier = Modifier.fillMaxWidth()
                                )
                            } else {
                                Text("E-mail de Cadastro PayPal:", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Medium, modifier = Modifier.padding(bottom = 6.dp))
                                OutlinedTextField(
                                    value = payPalEmail,
                                    onValueChange = { payPalEmail = it },
                                    placeholder = { Text("exemplo@paypal.com", color = Color(0xFF64748B)) },
                                    singleLine = true,
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                                    colors = OutlinedTextFieldDefaults.colors(
                                        focusedBorderColor = Color(0xFFFACC15),
                                        unfocusedBorderColor = Color(0x20FFFFFF),
                                        focusedTextColor = Color.White,
                                        unfocusedTextColor = Color.White
                                    ),
                                    modifier = Modifier.fillMaxWidth()
                                )
                            }
                            
                            Spacer(modifier = Modifier.height(16.dp))

                            // 2. Account Owner Name
                            Text("Nome Completo do Titular da Conta:", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Medium, modifier = Modifier.padding(bottom = 6.dp))
                            OutlinedTextField(
                                value = accountName,
                                onValueChange = { accountName = it },
                                placeholder = { Text("Nome Completo", color = Color(0xFF64748B)) },
                                singleLine = true,
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedBorderColor = Color(0xFFFACC15),
                                    unfocusedBorderColor = Color(0x20FFFFFF),
                                    focusedTextColor = Color.White,
                                    unfocusedTextColor = Color.White
                                ),
                                modifier = Modifier.fillMaxWidth()
                            )

                            Spacer(modifier = Modifier.height(16.dp))

                            // 3. Amount of Coins to withdraw
                            Text("Quantidade de Moedas para Sacar:", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Medium, modifier = Modifier.padding(bottom = 6.dp))
                            OutlinedTextField(
                                value = coinsInput,
                                onValueChange = { coinsInput = it.filter { ch -> ch.isDigit() } },
                                placeholder = { Text("Mínimo: 2000 Moedas", color = Color(0xFF64748B)) },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                suffix = { Text("Moedas", color = Color(0xFFFACC15), fontWeight = FontWeight.Bold) },
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedBorderColor = Color(0xFFFACC15),
                                    unfocusedBorderColor = Color(0x20FFFFFF),
                                    focusedTextColor = Color.White,
                                    unfocusedTextColor = Color.White
                                ),
                                modifier = Modifier.fillMaxWidth()
                            )

                            Spacer(modifier = Modifier.height(8.dp))

                            // Real time exchange calculations helper
                            val enteredCoins = coinsInput.toIntOrNull() ?: 0
                            val estimatedValue = enteredCoins * 0.005
                            if (enteredCoins > 0) {
                                Text(
                                    String.format("Você receberá: R$ %.2f", estimatedValue),
                                    color = Color(0xFF22C55E),
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                    modifier = Modifier.padding(vertical = 4.dp)
                                )
                            }
                        }
                    }
                }

                // Quick coins suggestions row
                item {
                    Text("VALORES RÁPIDOS", color = Color(0xFF64748B), fontWeight = FontWeight.Bold, fontSize = 12.sp)
                    Spacer(modifier = Modifier.height(4.dp))
                    
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        val suggestions = listOf(2000, 5000, 10000, 20000)
                        suggestions.forEach { amount ->
                            val valueReais = amount * 0.005
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .background(Color(0xFF1E293B), RoundedCornerShape(10.dp))
                                    .clickable { coinsInput = amount.toString() }
                                    .padding(vertical = 10.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text("$amount Co", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                                    Text(String.format("R$ %.0f", valueReais), color = Color(0xFF22C55E), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }

                // Limit information alert
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF0F172A)),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(imageVector = Icons.Default.Info, contentDescription = null, tint = Color(0xFFFACC15), modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                "Mínimo para saque: 2.000 moedas (R$ 10,00). O prazo de processamento é de 1 a 3 dias úteis.",
                                color = Color(0xFF94A3B8),
                                fontSize = 11.sp
                            )
                        }
                    }
                }

                // Trigger transaction execute button
                item {
                    val user = currentUser ?: User()
                    val amountToWithdraw = coinsInput.toIntOrNull() ?: 0

                    Button(
                        onClick = {
                            if (amountToWithdraw < 2000) {
                                Toast.makeText(context, "O valor mínimo de resgate é 2.000 moedas.", Toast.LENGTH_SHORT).show()
                                return@Button
                            }
                            if (user.coinsApproved < amountToWithdraw) {
                                Toast.makeText(context, "Saldo insuficiente para esta transação.", Toast.LENGTH_SHORT).show()
                                return@Button
                            }

                            isLoading = true
                            val type = if (isPixSelected) "withdraw_pix" else "withdraw_paypal"
                            
                            FirebaseHelper.requestWithdrawal(
                                type = type,
                                amount = amountToWithdraw,
                                pixKey = if (isPixSelected) pixKey else null,
                                payPalEmail = if (!isPixSelected) payPalEmail else null,
                                accountName = accountName,
                                onComplete = { success, msg ->
                                    isLoading = false
                                    Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
                                    if (success) {
                                        coinsInput = ""
                                        pixKey = ""
                                        payPalEmail = ""
                                        onNavigateBack()
                                    }
                                }
                            )
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF22C55E)),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp),
                        enabled = !isLoading && amountToWithdraw >= 2000 && user.coinsApproved >= amountToWithdraw
                    ) {
                        if (isLoading) {
                            CircularProgressIndicator(color = Color.White, modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
                        } else {
                            Text("Confirmar Resgate de Saldo", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun MethodTabButton(
    title: String,
    isSelected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .background(
                color = if (isSelected) Color(0xFFFACC15) else Color(0xFF1E293B),
                shape = RoundedCornerShape(10.dp)
            )
            .clickable { onClick() }
            .padding(vertical = 12.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = title,
            color = if (isSelected) Color(0xFF0F172A) else Color.White,
            fontWeight = FontWeight.Bold,
            fontSize = 14.sp
        )
    }
}
