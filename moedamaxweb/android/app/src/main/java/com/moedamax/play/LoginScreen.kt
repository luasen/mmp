package com.moedamax.play

import android.widget.Toast
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.firebase.auth.FirebaseAuth

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LoginScreen(
    onLoginSuccess: () -> Unit
) {
    val context = LocalContext.current
    var isSignUp by remember { mutableStateOf(false) }
    var currentStep by remember { mutableIntStateOf(1) } // Step 1: Input Account info, Step 2: Password & Confirm

    // Input States
    var emailOrPhone by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var confirmPassword by remember { mutableStateOf("") }
    var name by remember { mutableStateOf("") }
    var isLoading by remember { mutableStateOf(false) }

    val auth = FirebaseAuth.getInstance()

    val gradient = Brush.verticalGradient(
        colors = listOf(
            Color(0xFF0F172A),
            Color(0xFF0F172A),
            Color(0xFF020617)
        )
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(gradient)
            .padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
            modifier = Modifier.fillMaxWidth()
        ) {
            // Header Text
            Text(
                text = if (isSignUp) "Criar Nova Conta" else "Moeda Max Play",
                fontSize = 28.sp,
                fontWeight = FontWeight.Bold,
                color = Color.White,
                textAlign = TextAlign.Center
            )

            Text(
                text = if (isSignUp) "Registre-se para faturar muito hoje" else "Faça login para continuar faturando",
                fontSize = 14.sp,
                color = Color(0xFF94A3B8),
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(top = 4.dp, bottom = 32.dp)
            )

            // Step Progress Indicator
            Row(
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.padding(bottom = 24.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(4.dp),
                    color = if (currentStep >= 1) Color(0xFFFACC15) else Color(0x33FFFFFF),
                    modifier = Modifier
                        .width(40.dp)
                        .height(6.dp)
                ) {}
                Spacer(modifier = Modifier.width(8.dp))
                Surface(
                    shape = RoundedCornerShape(4.dp),
                    color = if (currentStep >= 2) Color(0xFFFACC15) else Color(0x33FFFFFF),
                    modifier = Modifier
                        .width(40.dp)
                        .height(6.dp)
                ) {}
            }

            // Dual stage sliding forms
            Card(
                colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    
                    // ETAPA 1: E-Mail ou Telefone
                    if (currentStep == 1) {
                        AnimatedVisibility(
                            visible = currentStep == 1,
                            enter = fadeIn() + slideInHorizontally(),
                            exit = fadeOut() + slideOutHorizontally()
                        ) {
                            Column {
                                if (isSignUp) {
                                    Text(
                                        text = "Qual é o seu nome completo?",
                                        color = Color.White,
                                        fontSize = 14.sp,
                                        fontWeight = FontWeight.Medium,
                                        modifier = Modifier.padding(bottom = 8.dp)
                                    )
                                    OutlinedTextField(
                                        value = name,
                                        onValueChange = { name = it },
                                        placeholder = { Text("Nome Completo", color = Color(0xFF64748B)) },
                                        singleLine = true,
                                        colors = OutlinedTextFieldDefaults.colors(
                                            focusedBorderColor = Color(0xFFFACC15),
                                            unfocusedBorderColor = Color(0x33FFFFFF),
                                            focusedTextColor = Color.White,
                                            unfocusedTextColor = Color.White
                                        ),
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    Spacer(modifier = Modifier.height(16.dp))
                                }

                                Text(
                                    text = "Insira seu E-mail ou Telefone:",
                                    color = Color.White,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Medium,
                                    modifier = Modifier.padding(bottom = 8.dp)
                                )
                                OutlinedTextField(
                                    value = emailOrPhone,
                                    onValueChange = { emailOrPhone = it },
                                    placeholder = { Text("E-mail ou Celular com DDD", color = Color(0xFF64748B)) },
                                    singleLine = true,
                                    keyboardOptions = KeyboardOptions(
                                        keyboardType = if (emailOrPhone.contains("@")) KeyboardType.Email else KeyboardType.Phone
                                    ),
                                    leadingIcon = {
                                        Icon(
                                            imageVector = if (emailOrPhone.contains("@")) Icons.Default.Email else Icons.Default.Phone,
                                            contentDescription = "Icon",
                                            tint = Color(0xFF94A3B8)
                                        )
                                    },
                                    colors = OutlinedTextFieldDefaults.colors(
                                        focusedBorderColor = Color(0xFFFACC15),
                                        unfocusedBorderColor = Color(0x33FFFFFF),
                                        focusedTextColor = Color.White,
                                        unfocusedTextColor = Color.White
                                    ),
                                    modifier = Modifier.fillMaxWidth()
                                )

                                Spacer(modifier = Modifier.height(24.dp))

                                Button(
                                    onClick = {
                                        if (isSignUp && name.isBlank()) {
                                            Toast.makeText(context, "Insira seu nome para continuar.", Toast.LENGTH_SHORT).show()
                                            return@Button
                                        }
                                        if (emailOrPhone.isBlank()) {
                                            Toast.makeText(context, "Campo obrigatório.", Toast.LENGTH_SHORT).show()
                                            return@Button
                                        }
                                        currentStep = 2
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFACC15)),
                                    shape = RoundedCornerShape(10.dp),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text("Avançar", color = Color(0xFF0F172A), fontWeight = FontWeight.Bold, fontSize = 16.sp)
                                }
                            }
                        }
                    }

                    // ETAPA 2: Senha & Confirmar
                    if (currentStep == 2) {
                        AnimatedVisibility(
                            visible = currentStep == 2,
                            enter = fadeIn() + slideInHorizontally(initialOffsetX = { it }),
                            exit = fadeOut() + slideOutHorizontally()
                        ) {
                            Column {
                                Text(
                                    text = "Crie uma Senha Segura:" + if (!isSignUp) "" else " (Mínimo de 6 parcelas)",
                                    color = Color.White,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Medium,
                                    modifier = Modifier.padding(bottom = 8.dp)
                                )
                                OutlinedTextField(
                                    value = password,
                                    onValueChange = { password = it },
                                    placeholder = { Text("Senha", color = Color(0xFF64748B)) },
                                    singleLine = true,
                                    visualTransformation = PasswordVisualTransformation(),
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                                    leadingIcon = {
                                        Icon(imageVector = Icons.Default.Lock, contentDescription = null, tint = Color(0xFF94A3B8))
                                    },
                                    colors = OutlinedTextFieldDefaults.colors(
                                        focusedBorderColor = Color(0xFFFACC15),
                                        unfocusedBorderColor = Color(0x33FFFFFF),
                                        focusedTextColor = Color.White,
                                        unfocusedTextColor = Color.White
                                    ),
                                    modifier = Modifier.fillMaxWidth()
                                )

                                if (isSignUp) {
                                    Spacer(modifier = Modifier.height(16.dp))
                                    Text(
                                        text = "Confirme a sua Senha:",
                                        color = Color.White,
                                        fontSize = 14.sp,
                                        fontWeight = FontWeight.Medium,
                                        modifier = Modifier.padding(bottom = 8.dp)
                                    )
                                    OutlinedTextField(
                                        value = confirmPassword,
                                        onValueChange = { confirmPassword = it },
                                        placeholder = { Text("Confirmar Senha", color = Color(0xFF64748B)) },
                                        singleLine = true,
                                        visualTransformation = PasswordVisualTransformation(),
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                                        leadingIcon = {
                                            Icon(imageVector = Icons.Default.Lock, contentDescription = null, tint = Color(0xFF94A3B8))
                                        },
                                        colors = OutlinedTextFieldDefaults.colors(
                                            focusedBorderColor = Color(0xFFFACC15),
                                            unfocusedBorderColor = Color(0x33FFFFFF),
                                            focusedTextColor = Color.White,
                                            unfocusedTextColor = Color.White
                                        ),
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                }

                                Spacer(modifier = Modifier.height(24.dp))

                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                    OutlinedButton(
                                        onClick = { currentStep = 1 },
                                        shape = RoundedCornerShape(10.dp),
                                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White),
                                        border = ButtonDefaults.outlinedButtonBorder.copy(width = 1.dp),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text("Voltar")
                                    }

                                    Button(
                                        onClick = {
                                            if (password.length < 6) {
                                                Toast.makeText(context, "Senha deve ter no mínimo 6 caracteres.", Toast.LENGTH_SHORT).show()
                                                return@Button
                                            }
                                            if (isSignUp && password != confirmPassword) {
                                                Toast.makeText(context, "Senhas não coincidem.", Toast.LENGTH_SHORT).show()
                                                return@Button
                                            }

                                            isLoading = true
                                            // Handle Firebase dynamic login/registration of email or fallback formats
                                            val completeEmail = if (emailOrPhone.contains("@")) {
                                                emailOrPhone.trim()
                                            } else {
                                                // Convert phone format to a shadow email login system securely (e.g., 5511999999999@moedamax.local)
                                                emailOrPhone.trim().filter { it.isDigit() } + "@moedamax.local"
                                            }

                                            if (isSignUp) {
                                                auth.createUserWithEmailAndPassword(completeEmail, password)
                                                    .addOnSuccessListener { result ->
                                                        val user = result.user
                                                        if (user != null) {
                                                            FirebaseHelper.registerUserInFirestore(
                                                                uid = user.uid,
                                                                name = name.ifBlank { "Membro Max" },
                                                                email = completeEmail,
                                                                onComplete = { success, error ->
                                                                    isLoading = false
                                                                    if (success) {
                                                                        Toast.makeText(context, "Bem-vindo ao Moeda Max Play!", Toast.LENGTH_LONG).show()
                                                                        onLoginSuccess()
                                                                    } else {
                                                                        Toast.makeText(context, "Erro Firestore: $error", Toast.LENGTH_LONG).show()
                                                                    }
                                                                }
                                                            )
                                                        }
                                                    }
                                                    .addOnFailureListener { e ->
                                                        isLoading = false
                                                        Toast.makeText(context, "Falha ao registrar: ${e.localizedMessage}", Toast.LENGTH_LONG).show()
                                                    }
                                            } else {
                                                auth.signInWithEmailAndPassword(completeEmail, password)
                                                    .addOnSuccessListener {
                                                        isLoading = false
                                                        Toast.makeText(context, "Login efetuado com sucesso!", Toast.LENGTH_SHORT).show()
                                                        onLoginSuccess()
                                                    }
                                                    .addOnFailureListener { e ->
                                                        isLoading = false
                                                        Toast.makeText(context, "Falha ao logar: Credenciais incorretas", Toast.LENGTH_LONG).show()
                                                    }
                                            }
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFACC15)),
                                        shape = RoundedCornerShape(10.dp),
                                        modifier = Modifier.weight(1.5f),
                                        enabled = !isLoading
                                    ) {
                                        if (isLoading) {
                                            CircularProgressIndicator(color = Color(0xFF0F172A), modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
                                        } else {
                                            Text(if (isSignUp) "Registrar" else "Login", color = Color(0xFF0F172A), fontWeight = FontWeight.Bold)
                                        }
                                    }
                                }
                            }
                        }
                    }

                }
            }

            Spacer(modifier = Modifier.height(24.dp))

            // Text toggles
            Text(
                text = if (isSignUp) "Já possui uma conta? Faça login" else "Novo por aqui? Crie sua conta grátis",
                color = Color(0xFF94A3B8),
                fontSize = 14.sp,
                fontWeight = FontWeight.Medium,
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .clickable {
                        isSignUp = !isSignUp
                        currentStep = 1
                    }
                    .padding(8.dp)
            )

            Spacer(modifier = Modifier.height(16.dp))

            // Divisor "ou"
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.padding(vertical = 16.dp)
            ) {
                HorizontalDivider(color = Color(0x20FFFFFF), modifier = Modifier.weight(1f))
                Text("OU", color = Color(0xFF64748B), fontSize = 12.sp, modifier = Modifier.padding(horizontal = 16.dp))
                HorizontalDivider(color = Color(0x20FFFFFF), modifier = Modifier.weight(1f))
            }

            // Google login simulation / instruction button
            Button(
                onClick = {
                    // Google Sign-In is simulated for easy copy/use.
                    // Authenticates a temporary randomized user or notifies how to plug native Google Client ID easily
                    isLoading = true
                    val mockGoogleEmail = "user_google_" + (1000..9999).random() + "@gmail.com"
                    val mockName = "Google Player"
                    
                    auth.createUserWithEmailAndPassword(mockGoogleEmail, "GoogleMaxSafeAuth2026")
                        .addOnSuccessListener { authResult ->
                            val uid = authResult.user?.uid ?: ""
                            FirebaseHelper.registerUserInFirestore(uid, mockName, mockGoogleEmail) { success, _ ->
                                isLoading = false
                                if (success) {
                                    Toast.makeText(context, "Conectado via Google!", Toast.LENGTH_SHORT).show()
                                    onLoginSuccess()
                                }
                            }
                        }
                        .addOnFailureListener {
                            auth.signInWithEmailAndPassword(mockGoogleEmail, "GoogleMaxSafeAuth2026")
                                .addOnSuccessListener {
                                    isLoading = false
                                    Toast.makeText(context, "Conectado via Google!", Toast.LENGTH_SHORT).show()
                                    onLoginSuccess()
                                }
                                .addOnFailureListener { err ->
                                    isLoading = false
                                    Toast.makeText(context, "Erro simular Google: ${err.localizedMessage}", Toast.LENGTH_SHORT).show()
                                }
                        }
                },
                colors = ButtonDefaults.buttonColors(containerColor = Color.White),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.fillMaxWidth(),
                enabled = !isLoading
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        "G  ", 
                        fontWeight = FontWeight.Black, 
                        fontSize = 18.sp, 
                        color = Color(0xFFEA4335)
                    )
                    Text("Entrar de Graça com o Google", color = Color(0xFF1E293B), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
