import {
  GlassView,
  type GlassViewProps,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { cn } from "heroui-native";
import { Platform, View } from "react-native";
import { useResolveClassNames } from "uniwind";

// Liquid glass do iOS 26. Checado uma vez: no Android, iOS < 26 ou betas sem a API,
// cai num View comum com `fallbackClassName` (o visual sólido de antes).
export const HAS_LIQUID_GLASS =
  Platform.OS === "ios" &&
  isLiquidGlassAvailable() &&
  isGlassEffectAPIAvailable();

type Props = GlassViewProps & {
  className?: string;
  fallbackClassName?: string;
};

/** Superfície de vidro para o que flutua sobre conteúdo (tab bar, CTA, header). */
export function GlassSurface({
  className = "",
  fallbackClassName,
  style,
  glassEffectStyle,
  tintColor,
  isInteractive,
  colorScheme,
  ...props
}: Props) {
  // `withUniwind(GlassView)` faz o vidro sumir; resolver as classes em style funciona.
  const resolved = useResolveClassNames(className);
  if (HAS_LIQUID_GLASS) {
    return (
      <GlassView
        style={[resolved, style]}
        glassEffectStyle={glassEffectStyle}
        tintColor={tintColor}
        isInteractive={isInteractive}
        colorScheme={colorScheme}
        {...props}
      />
    );
  }
  return (
    <View
      className={cn(className, fallbackClassName)}
      style={style}
      {...props}
    />
  );
}
