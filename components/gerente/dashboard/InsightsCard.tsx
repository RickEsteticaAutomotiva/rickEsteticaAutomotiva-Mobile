import { Text, View } from 'react-native';

type Props = { insights: string[] };

export function InsightsCard({ insights }: Props) {
  if (insights.length === 0) return null;

  return (
    <View className="rounded-xl bg-white p-4 shadow-sm">
      <Text className="text-base font-bold text-gray-900">Insights para o gerente</Text>
      <Text className="mb-3 mt-1 text-sm text-gray-500">Sugestões geradas por IA a partir dos indicadores da dashboard.</Text>
      {insights.map((insight, index) => (
        <View key={`${index}-${insight}`} className="mb-2 flex-row">
          <Text className="mr-2 text-amber-500">•</Text>
          <Text className="flex-1 text-sm leading-5 text-gray-700">{insight}</Text>
        </View>
      ))}
    </View>
  );
}
