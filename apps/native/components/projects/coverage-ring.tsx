import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { EASE_OUT } from "@/lib/motion";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const SIZE = 88;
const STROKE = 7;
const RADIUS = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * RADIUS;

/**
 * Anel de cobertura. Preenche de 0 até o valor quando o resultado chega (momento raro,
 * uma vez por entrega): explica de onde veio o número. Com movimento reduzido, aparece pronto.
 */
export function CoverageRing({ coverage }: { coverage: number | null }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    const target = (coverage ?? 0) / 100;
    progress.set(
      reduced
        ? target
        : withTiming(target, { duration: 550, easing: EASE_OUT }),
    );
  }, [coverage, reduced, progress]);

  const arc = useAnimatedProps(() => ({
    strokeDashoffset: LENGTH * (1 - progress.get()),
  }));

  return (
    <View
      className="size-22 items-center justify-center"
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: coverage ?? 0 }}
    >
      <Svg
        width={SIZE}
        height={SIZE}
        style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}
      >
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke="#2F6BFF"
          strokeOpacity={0.15}
          strokeWidth={STROKE}
          fill="none"
        />
        <AnimatedCircle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke="#2F6BFF"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={LENGTH}
          fill="none"
          animatedProps={arc}
        />
      </Svg>
      <Text className="font-bold text-[20px] text-ink">
        {coverage !== null ? `${coverage}%` : "—"}
      </Text>
      <Text className="text-[11px] text-ink3">cobertura</Text>
    </View>
  );
}
