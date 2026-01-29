import React from "react";
import { View, StyleSheet } from "react-native";
import { Slider } from "@react-native-community/slider";
import { colors } from "../theme/colors";

export default function CustomSlider({ value, onValueChange, ...props }) {
  return (
    <View style={styles.container}>
      <Slider
        style={styles.slider}
        value={value}
        onValueChange={onValueChange}
        minimumTrackTintColor={colors.accent}
        maximumTrackTintColor={colors.background}
        thumbTintColor={colors.accent}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  slider: {
    width: "100%",
    height: 40,
  },
});
