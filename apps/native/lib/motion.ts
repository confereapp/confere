import { cubicBezier, Easing } from "react-native-reanimated";

// Curvas do app (Emil Kowalski). Nunca ease-in em UI: atrasa o momento que o usuário observa.
/** Entradas, saídas e feedback de toque. */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
/** Algo que se move de um ponto a outro já na tela. */
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

// As mesmas curvas para transições CSS do Reanimated (não aceitam string "cubic-bezier(...)").
export const CSS_EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
export const CSS_EASE_IN_OUT = cubicBezier(0.77, 0, 0.175, 1);
