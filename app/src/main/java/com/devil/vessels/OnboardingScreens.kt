package com.devil.vessels

import androidx.compose.animation.core.*
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

@Composable
fun NameInputScreen(onNameEntered: (String) -> Unit, audioManager: VesselsAudioManager) {
    var name by remember { mutableStateOf("") }

    Box(modifier = Modifier.fillMaxSize().background(Color.Black), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("State your name...", color = Color.White, fontSize = 24.sp, modifier = Modifier.padding(bottom = 16.dp))

            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                singleLine = true,
                colors = TextFieldDefaults.colors(
                    focusedTextColor = Color.White,
                    unfocusedTextColor = Color.White,
                    focusedContainerColor = Color.Transparent,
                    unfocusedContainerColor = Color.Transparent
                ),
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
                modifier = Modifier.padding(horizontal = 32.dp).fillMaxWidth()
            )

            Spacer(modifier = Modifier.height(32.dp))

            Button(
                onClick = {
                    if (name.isNotBlank()) {
                        audioManager.performHapticFeedback()
                        onNameEntered(name)
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF880000))
            ) {
                Text("Enter the Realm", color = Color.White)
            }
        }
    }
}

@Composable
fun CoverPageScreen(onContinue: () -> Unit) {
    Box(modifier = Modifier.fillMaxSize()) {
        Image(
            painter = painterResource(id = R.drawable.cover_page),
            contentDescription = "Cover Page",
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize()
        )
        Button(
            onClick = onContinue,
            colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
            modifier = Modifier.fillMaxSize()
        ) {}
    }
}

@Composable
fun WarningScreen(userName: String, onFinished: () -> Unit) {
    val warningText = """
        Welcome, $userName. Your presence in the registry is confirmed.
        
        You have entered the realm of VESSELS. There is no turning back from this point forward.
        
        Read the manuscript carefully. Take your time, but do not stop. It is highly advised that you complete this journey as quickly as you can, lest the entities detailed within take an interest in your hesitation.
        
        Do not uninstall this application before the final chapter.
        
        Read at your own risk. When the end is reached, contact the Devil with your feedback.
    """.trimIndent()

    var displayedText by remember { mutableStateOf("") }
    var isSkipped by remember { mutableStateOf(false) }
    val scrollState = rememberScrollState()

    LaunchedEffect(isSkipped) {
        if (isSkipped) {
            displayedText = warningText
            delay(2500)
            onFinished()
        } else {
            warningText.forEach { char ->
                if (isSkipped) return@LaunchedEffect
                displayedText += char
                delay(45)
                scrollState.animateScrollTo(scrollState.maxValue)
            }
            delay(3000)
            onFinished()
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
            .clickable { isSkipped = true }
            .padding(32.dp)
    ) {
        Text(
            text = displayedText,
            color = Color(0xFFCCCCCC),
            fontSize = 18.sp,
            lineHeight = 28.sp,
            textAlign = TextAlign.Start,
            modifier = Modifier.fillMaxSize().verticalScroll(scrollState)
        )
    }
}