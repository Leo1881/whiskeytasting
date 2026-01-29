import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as Linking from "expo-linking";
import * as Font from "expo-font";
import {
  useFonts,
  PlayfairDisplay_400Regular,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from "@expo-google-fonts/playfair-display";
import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
} from "@expo-google-fonts/montserrat";
import { SocketProvider } from "./src/context/SocketContext";
import { SessionProvider } from "./src/context/SessionContext";

import JoinScreen from "./src/screens/JoinScreen";
import WaitingScreen from "./src/screens/WaitingScreen";
import RatingAndPriceScreen from "./src/screens/RatingAndPriceScreen";
import SummaryScreen from "./src/screens/SummaryScreen";
import ResultsScreen from "./src/screens/ResultsScreen";
import HistoryScreen from "./src/screens/HistoryScreen";
import AdminHomeScreen from "./src/screens/AdminHomeScreen";
import CreateTastingScreen from "./src/screens/CreateTastingScreen";
import SessionControlScreen from "./src/screens/SessionControlScreen";
import QRScannerScreen from "./src/screens/QRScannerScreen";
import MemberJoinScreen from "./src/screens/MemberJoinScreen";
import ThankYouScreen from "./src/screens/ThankYouScreen";

const Stack = createNativeStackNavigator();

// Deep link handler
const linking = {
  prefixes: ["tastingroom://"],
  config: {
    screens: {
      MemberJoin: "join/:sessionId",
    },
  },
};

export default function App() {
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
  });

  if (!fontsLoaded) {
    return null; // Or a loading screen
  }

  return (
    <SafeAreaProvider>
      <SocketProvider>
        <SessionProvider>
          <NavigationContainer linking={linking}>
            <StatusBar style="light" />
            <Stack.Navigator
              screenOptions={{
                headerStyle: { backgroundColor: "#283645" },
                headerTintColor: "#fff",
                headerTitleStyle: { fontWeight: "bold" },
                contentStyle: { backgroundColor: "#283645" },
              }}
            >
              <Stack.Screen
                name="Join"
                component={JoinScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="QRScanner"
                component={QRScannerScreen}
                options={{ title: "Scan QR Code", headerShown: true }}
              />
              <Stack.Screen
                name="MemberJoin"
                component={MemberJoinScreen}
                options={{ title: "Join Tasting", headerShown: false }}
              />
              <Stack.Screen
                name="AdminHome"
                component={AdminHomeScreen}
                options={{ title: "Admin" }}
              />
              <Stack.Screen
                name="CreateTasting"
                component={CreateTastingScreen}
                options={{ title: "Create Tasting" }}
              />
              <Stack.Screen
                name="SessionControl"
                component={SessionControlScreen}
                options={{ title: "Session Control" }}
              />
              <Stack.Screen
                name="Waiting"
                component={WaitingScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="RatingAndPrice"
                component={RatingAndPriceScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="Summary"
                component={SummaryScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="Results"
                component={ResultsScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="History"
                component={HistoryScreen}
                options={{ title: "Tasting History" }}
              />
              <Stack.Screen
                name="ThankYou"
                component={ThankYouScreen}
                options={{ headerShown: false }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </SessionProvider>
      </SocketProvider>
    </SafeAreaProvider>
  );
}
