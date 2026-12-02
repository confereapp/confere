import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { EASE_IN_OUT } from "@/lib/motion";

type Tab<K extends string> = { key: K; label: string };

const PADDING = 4; // p-1

/**
 * Controle segmentado com o fundo do item ativo deslizando até o novo item: mostra de onde
 * a seleção saiu (consistência espacial). 220ms ease-in-out porque o fundo se move na tela.
 */
export function FilterTabs<K extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Tab<K>[];
  value: K;
  onChange: (key: K) => void;
}) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    tabs.findIndex((t) => t.key === value),
  );
  const segment = width > 0 ? (width - PADDING * 2) / tabs.length : 0;
  const x = useSharedValue(0);
  const placed = useSharedValue(false);

  useEffect(() => {
    if (!segment) return;
    const target = index * segment;
    // Primeira medição: posiciona sem animar, para o fundo não "voar" ao abrir a tela.
    if (!placed.get() || reduced) {
      x.set(target);
      placed.set(true);
      return;
    }
    x.set(withTiming(target, { duration: 220, easing: EASE_IN_OUT }));
  }, [index, segment, reduced, x, placed]);

  const pill = useAnimatedStyle(() => ({
    width: segment,
    transform: [{ translateX: x.get() }],
  }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      className="flex-row rounded-2xl border border-line-glass bg-glass p-1 shadow-sm"
      accessibilityRole="tablist"
    >
      {segment > 0 ? (
        <Animated.View
          pointerEvents="none"
          className="absolute top-1 bottom-1 left-1 rounded-xl bg-card shadow-sm"
          style={pill}
        />
      ) : null}
      {tabs.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (active) return;
              Haptics.selectionAsync();
              onChange(item.key);
            }}
            className="flex-1 items-center justify-center rounded-xl py-2"
          >
            <Text
              className={`text-[12.5px] ${
                active ? "font-semibold text-ink" : "font-medium text-ink3"
              }`}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
