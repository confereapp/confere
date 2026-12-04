import type { Ionicons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import type { SFSymbol } from "expo-symbols";
import type React from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";
import { GlassSurface, HAS_LIQUID_GLASS } from "@/components/ui/glass-surface";
import { Icon } from "@/components/ui/icon";

type BottomTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>
>[0];

const TAB_ITEMS: Array<{
  name: string;
  href: "/(tabs)" | "/projects" | "/check" | "/profile";
  label: string;
  icon: SFSymbol;
  activeIcon: SFSymbol;
  fallback: keyof typeof Ionicons.glyphMap;
}> = [
  {
    name: "index",
    href: "/(tabs)",
    label: "Início",
    icon: "house",
    activeIcon: "house.fill",
    fallback: "home-outline",
  },
  {
    name: "projects",
    href: "/projects",
    label: "Projetos",
    icon: "folder",
    activeIcon: "folder.fill",
    fallback: "folder-outline",
  },
  {
    name: "check",
    href: "/check",
    label: "Novo projeto",
    icon: "plus.circle",
    activeIcon: "plus.circle.fill",
    fallback: "add-circle-outline",
  },
  {
    name: "profile",
    href: "/profile",
    label: "Perfil",
    icon: "person",
    activeIcon: "person.fill",
    fallback: "person-outline",
  },
];

function BottomPillTabBar({ state, descriptors }: BottomTabBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const brandColor = (useCSSVariable("--color-brand") as string) || "#2F6BFF";
  const inactiveColor = (useCSSVariable("--ink2") as string) || "#5B6270";

  return (
    <View
      pointerEvents="box-none"
      style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      className="absolute right-0 bottom-0 left-0 px-5"
    >
      <GlassSurface
        className="h-[62px] flex-row items-center justify-around rounded-full px-2"
        fallbackClassName="border border-line-glass bg-card shadow-black/10 shadow-md"
      >
        {TAB_ITEMS.map((item) => {
          const routeIndex = state.routes.findIndex(
            (r) => r.name === item.name,
          );
          if (routeIndex === -1) return null;

          const route = state.routes[routeIndex];
          const { options } = descriptors[route.key];
          const isFocused = state.index === routeIndex;
          const tintColor = isFocused ? brandColor : inactiveColor;

          const onPress = () => {
            if (!isFocused) {
              router.navigate(item.href);
            }
          };

          return (
            <Pressable
              key={item.name}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={
                options.tabBarAccessibilityLabel ?? item.label
              }
              onPress={onPress}
              className="flex-1 items-center justify-center gap-1 py-1.5 active:opacity-75"
            >
              <Icon
                name={isFocused ? item.activeIcon : item.icon}
                fallback={item.fallback}
                size={19}
                color={tintColor}
              />
              <Text
                numberOfLines={1}
                className={
                  isFocused
                    ? "font-semibold text-[11px] text-brand"
                    : "text-[11px] text-ink2"
                }
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </GlassSurface>
    </View>
  );
}

// SF Symbols na tab bar nativa ficam grandes e não aceitam tamanho; PNGs de 22pt dos
// mesmos Ionicons do fallback (assets/tabs, gerados da fonte) ficam na proporção certa.
const NATIVE_TAB_ICONS: Record<string, { default: number; selected: number }> = {
  index: {
    default: require("@/assets/tabs/home-outline.png"),
    selected: require("@/assets/tabs/home.png"),
  },
  projects: {
    default: require("@/assets/tabs/folder-outline.png"),
    selected: require("@/assets/tabs/folder.png"),
  },
  check: {
    default: require("@/assets/tabs/add-circle-outline.png"),
    selected: require("@/assets/tabs/add-circle.png"),
  },
  profile: {
    default: require("@/assets/tabs/person-outline.png"),
    selected: require("@/assets/tabs/person.png"),
  },
};

// iOS 26: a tab bar nativa do sistema, com o liquid glass e a lente de seleção de verdade.
function NativeGlassTabs() {
  const brandColor = (useCSSVariable("--color-brand") as string) || "#2F6BFF";
  return (
    <NativeTabs tintColor={brandColor}>
      {TAB_ITEMS.map((item) => (
        <NativeTabs.Trigger key={item.name} name={item.name}>
          <NativeTabs.Trigger.Icon
            src={NATIVE_TAB_ICONS[item.name]}
            renderingMode="template"
          />
          <NativeTabs.Trigger.Label>{item.label}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}

export default function TabsLayout() {
  if (HAS_LIQUID_GLASS) return <NativeGlassTabs />;
  return (
    <Tabs
      tabBar={(props) => <BottomPillTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Início" }} />
      <Tabs.Screen name="projects" options={{ title: "Projetos" }} />
      <Tabs.Screen name="check" options={{ title: "Novo projeto" }} />
      <Tabs.Screen name="profile" options={{ title: "Perfil" }} />
    </Tabs>
  );
}
