import { useState } from "react";
import { Pressable, type PressableProps } from "react-native";
import Animated from "react-native-reanimated";
import { CSS_EASE_OUT } from "@/lib/motion";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Toque confirmado na hora em que o dedo encosta (não ao soltar): escala 0.97 em
// 120ms com ease-out forte. Transição CSS do Reanimated, roda na thread de UI.
const BASE = {
  transform: [{ scale: 1 }],
  transitionProperty: "transform",
  transitionDuration: 120,
  transitionTimingFunction: CSS_EASE_OUT,
} as const;
const PRESSED = { transform: [{ scale: 0.97 }] } as const;

type Props = PressableProps & { className?: string };

/** Drop-in de `Pressable` para botões e cartões: mesmo uso, com feedback de escala. */
export function PressableScale({
  onPressIn,
  onPressOut,
  style,
  disabled,
  ...props
}: Props) {
  const [pressed, setPressed] = useState(false);
  return (
    <AnimatedPressable
      disabled={disabled}
      pressRetentionOffset={16}
      onPressIn={(e) => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={[BASE, pressed && !disabled && PRESSED, style as object]}
      {...props}
    />
  );
}
