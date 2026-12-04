import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CoverageRing } from "@/components/projects/coverage-ring";
import { FilterTabs } from "@/components/projects/filter-tabs";
import { Blob } from "@/components/ui/blob";
import { Icon } from "@/components/ui/icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { GlassSurface } from "@/components/ui/glass-surface";
import { ScreenHeader } from "@/components/ui/screen-header";
import {
  ANALYSIS_POLL_INTERVAL,
  getResultStatusStyle,
  isAnalysisPending,
} from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";
import { queryClient, trpc } from "@/lib/trpc";

type FilterTab = "todos" | "pendentes" | "atendidos";

// Entrada dos itens quando a análise termina: 35ms entre itens, teto em 8 para a lista
// inteira chegar em menos de meio segundo. Builders fora do componente (não recriar por render).
const ROW_ENTER = Array.from({ length: 9 }, (_, i) =>
  FadeInDown.duration(260)
    .delay(i * 35)
    .easing(EASE_OUT),
);

export default function ConferenceResultScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { projectId, submissionId } = useLocalSearchParams<{
    projectId: string;
    submissionId: string;
  }>();
  const [tab, setTab] = useState<FilterTab>("todos");

  const {
    data: project,
    isLoading,
    isError,
  } = useQuery(
    trpc.project.getById.queryOptions(
      { id: projectId ?? "" },
      {
        enabled: Boolean(projectId),
        refetchInterval: (query) => {
          const subs = query.state.data?.submissions ?? [];
          const current = submissionId
            ? subs.find((s) => s.id === submissionId)
            : subs[0];
          return current && isAnalysisPending(current)
            ? ANALYSIS_POLL_INTERVAL
            : false;
        },
      },
    ),
  );

  // A análise terminou com o usuário olhando: só então os itens entram em sequência e o
  // celular confirma com um haptic. Abrir um resultado antigo mostra tudo pronto, sem animação.
  const current = submissionId
    ? project?.submissions.find((s) => s.id === submissionId)
    : project?.submissions[0];
  const pending = current ? isAnalysisPending(current) : undefined;
  // Precisa estar true ANTES da renderização em que os itens montam: `entering` só vale na montagem.
  const [sawPending, setSawPending] = useState(false);
  const notified = useRef(false);
  useEffect(() => {
    if (pending) setSawPending(true);
    if (
      sawPending &&
      pending === false &&
      current?.status === "concluido" &&
      !notified.current
    ) {
      notified.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Início e Projetos guardam a lista de antes da análise ("Pendente", sem cobertura).
      queryClient.invalidateQueries(trpc.project.list.queryFilter());
    }
  }, [pending, sawPending, current?.status]);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#2F6BFF" />
      </View>
    );
  }

  if (isError || !project) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Resultado" />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center font-semibold text-[16px] text-ink">
            Projeto não encontrado
          </Text>
          <Text className="mt-1 text-center text-[13px] text-ink3">
            Não foi possível carregar o resultado desta entrega.
          </Text>
        </View>
      </View>
    );
  }

  const submission = submissionId
    ? project.submissions.find((s) => s.id === submissionId)
    : project.submissions[0];

  if (!submission) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Resultado" subtitle={project.name} />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center font-semibold text-[16px] text-ink">
            {submissionId
              ? "Entrega não encontrada"
              : "Nenhuma entrega enviada"}
          </Text>
          <Text className="mt-1 text-center text-[13px] text-ink3">
            {submissionId
              ? "Esta entrega não existe mais ou foi removida."
              : "Envie a primeira versão para conferir os requisitos."}
          </Text>
        </View>
      </View>
    );
  }

  const requirementMap = new Map(project.requirements.map((r) => [r.id, r]));
  // O banco não garante a ordem dos resultados; segue a ordem dos requisitos da rubrica.
  const position = new Map(project.requirements.map((r, i) => [r.id, i]));
  const results = [...submission.results].sort(
    (a, b) =>
      (position.get(a.requirementId) ?? 0) -
      (position.get(b.requirementId) ?? 0),
  );

  const atendidosCount = results.filter((r) => r.status === "atendido").length;
  const revisarCount = results.filter((r) => r.status === "revisar").length;
  const faltandoCount = results.filter((r) => r.status === "faltando").length;
  const coverage = submission.coverage;

  const scoreboard = [
    { label: "Atendidos", count: atendidosCount, dot: "bg-ok" },
    { label: "Revisar", count: revisarCount, dot: "bg-warn" },
    { label: "Faltando", count: faltandoCount, dot: "bg-err" },
  ];

  const filterTabs: { key: FilterTab; label: string }[] = [
    { key: "todos", label: `Todos ${results.length}` },
    { key: "pendentes", label: `Pendentes ${revisarCount + faltandoCount}` },
    { key: "atendidos", label: `Atendidos ${atendidosCount}` },
  ];

  const emptyState =
    submission.status === "erro"
      ? {
          title: "Erro na análise",
          body:
            submission.analysisMessage ??
            "Não foi possível analisar esta entrega.",
        }
      : submission.status === "processando"
        ? {
            title: "Analisando entrega",
            body: "A IA está conferindo os requisitos selecionados. Isso pode levar alguns minutos.",
          }
        : submission.status === "aguardando_analise"
          ? submission.analysisMessage
            ? {
                title: "Análise indisponível",
                body: submission.analysisMessage,
              }
            : {
                title: "Na fila de análise",
                body: "A conferência começa em instantes.",
              }
          : {
              title: "Nenhum resultado",
              body: "A análise terminou sem resultados para esta entrega.",
            };

  const filtered = results.filter((item) => {
    if (tab === "pendentes") return item.status !== "atendido";
    if (tab === "atendidos") return item.status === "atendido";
    return true;
  });

  return (
    <View className="flex-1 overflow-hidden bg-canvas">
      <Blob
        color="#2F6BFF"
        className="-top-[120px] -left-[80px] size-[360px] opacity-[0.16] dark:opacity-[0.28]"
      />
      <Blob
        color="#10B981"
        className="top-[320px] -right-[120px] size-[300px] opacity-[0.12] dark:opacity-[0.20]"
      />

      <ScreenHeader
        title={submission ? `Entrega ${submission.version}` : "Resultado"}
        subtitle={submission?.filename ?? project.name}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: insets.bottom + 110,
          gap: 16,
        }}
      >
        <View className="flex-row items-center rounded-3xl border border-line-glass bg-glass p-5 shadow-sm">
          <CoverageRing coverage={coverage} />

          <View className="ml-5 flex-1 gap-2">
            {scoreboard.map((item) => (
              <View
                key={item.label}
                className="flex-row items-center justify-between"
              >
                <View className="flex-row items-center gap-2">
                  <View className={`size-2 rounded-full ${item.dot}`} />
                  <Text className="text-[13.5px] text-ink2">{item.label}</Text>
                </View>
                <Text className="font-bold text-[14px] text-ink">
                  {item.count}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {results.length === 0 ? (
          <View className="items-center rounded-3xl border border-line-glass bg-glass px-6 py-8 shadow-sm">
            {isAnalysisPending(submission) ? (
              <ActivityIndicator className="mb-3" color="#2F6BFF" />
            ) : (
              <View className="mb-3 size-12 items-center justify-center rounded-2xl bg-brand/10">
                <Icon
                  name="checkmark.seal"
                  fallback="checkmark-circle-outline"
                  size={22}
                  color="#2F6BFF"
                />
              </View>
            )}
            <Text className="font-semibold text-[16px] text-ink">
              {emptyState.title}
            </Text>
            <Text className="mt-1 text-center text-[13px] text-ink3 leading-[19px]">
              {emptyState.body}
            </Text>
          </View>
        ) : (
          <>
            <FilterTabs
              tabs={filterTabs}
              value={tab}
              onChange={(key) => {
                // Trocar de filtro não repete a entrada: ela é só para a chegada do resultado.
                setSawPending(false);
                setTab(key);
              }}
            />

            <View className="overflow-hidden rounded-3xl border border-line-glass bg-glass shadow-sm">
              {filtered.map((item, idx) => {
                const style = getResultStatusStyle(item.status);

                return (
                  <Animated.View
                    key={item.id}
                    entering={
                      sawPending ? ROW_ENTER[Math.min(idx, 8)] : undefined
                    }
                  >
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: "/projects/requirement-detail",
                          params: {
                            projectId: project.id,
                            submissionId: submission.id,
                            resultId: item.id,
                          },
                        })
                      }
                      className={`p-4 active:bg-card/50 ${
                        idx < filtered.length - 1
                          ? "border-line-glass border-b"
                          : ""
                      }`}
                    >
                      <View className="flex-row items-center justify-between gap-3">
                        <View className="flex-1 flex-row items-center gap-2.5">
                          <View
                            className={`size-2 shrink-0 rounded-full ${style.dot}`}
                          />
                          <Text
                            numberOfLines={2}
                            className="flex-1 font-semibold text-[14.5px] text-ink"
                          >
                            {requirementMap.get(item.requirementId)?.title ??
                              "Requisito"}
                          </Text>
                        </View>

                        <View
                          className={`rounded-full px-2.5 py-0.5 ${style.bg}`}
                        >
                          <Text
                            className={`font-semibold text-[11.5px] ${style.text}`}
                          >
                            {style.label}
                          </Text>
                        </View>
                      </View>

                      {item.feedback ? (
                        <Text className="mt-1.5 pl-4.5 text-[13px] text-ink2 leading-[19px]">
                          {item.feedback}
                        </Text>
                      ) : null}

                      {item.quote ? (
                        <View className="mt-2 ml-4.5 rounded-2xl bg-card/70 p-3">
                          <Text
                            numberOfLines={2}
                            className="text-[12.5px] text-ink2 italic leading-[18px]"
                          >
                            “{item.quote}”
                          </Text>
                        </View>
                      ) : null}
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <View
        pointerEvents="box-none"
        style={{ paddingBottom: Math.max(insets.bottom, 18) }}
        className="absolute right-0 bottom-0 left-0 px-5"
      >
        <PressableScale
          onPress={() =>
            router.push({
              pathname: "/projects/submission",
              params: { projectId: project.id },
            })
          }
          className="rounded-full shadow-brand-button"
        >
          <GlassSurface
            tintColor="#2F6BFF"
            className="h-[52px] items-center justify-center rounded-full"
            fallbackClassName="bg-brand"
          >
            <Text className="font-semibold text-[15px] text-white">
              Enviar nova entrega
            </Text>
          </GlassSurface>
        </PressableScale>
      </View>
    </View>
  );
}
