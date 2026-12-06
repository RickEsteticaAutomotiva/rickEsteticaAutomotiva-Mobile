import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import type { FaturamentoConcluido } from '../../../hooks/useDashboardGerente';
import { formatarPreco } from '../../../utils';

export function FaturamentoConcluidoCard({ faturamento }: { faturamento: FaturamentoConcluido }) {
  const positivo = faturamento.variacaoPercentual >= 0;
  const corVariacao = positivo ? '#16A34A' : '#DC2626';

  return (
    <View className="rounded-2xl bg-white p-4 shadow-sm">
      <Text className="text-xs font-semibold uppercase text-gray-400">Faturamento concluído</Text>
      <Text className="mt-1 text-sm text-gray-500">OS concluídas nos últimos 30 dias</Text>
      <Text className="mt-2 text-2xl font-bold text-gray-900">{formatarPreco(faturamento.valor)}</Text>

      <View className="mt-3 flex-row items-center gap-1">
        {faturamento.comparacaoDisponivel ? (
          <>
            <Ionicons name={positivo ? 'trending-up' : 'trending-down'} size={15} color={corVariacao} />
            <Text className="text-sm font-semibold" style={{ color: corVariacao }}>
              {Math.abs(faturamento.variacaoPercentual).toFixed(1)}%
            </Text>
            <Text className="text-xs text-gray-500">vs. 30 dias anteriores</Text>
          </>
        ) : (
          <Text className="text-xs text-gray-500">Sem faturamento anterior para comparar</Text>
        )}
      </View>
    </View>
  );
}
