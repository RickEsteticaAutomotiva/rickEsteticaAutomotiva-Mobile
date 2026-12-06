import { Text, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import type { PontoFaturamento } from '../../../hooks/useDashboardGerente';

function rotuloData(dataIso: string) {
  const partes = dataIso.split('-');
  return partes.length === 3 ? `${partes[2]}/${partes[1]}` : dataIso;
}

function calcularEscalaEixoY(valorMaximo: number) {
  const passo = 200;
  return Math.max(passo, Math.ceil(valorMaximo / passo) * passo);
}

function rotuloValorEixo(valor: string) {
  const valorCompacto = new Intl.NumberFormat('pt-BR', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(valor));

  return `R$ ${valorCompacto}`;
}

export function FaturamentoChart({ pontos }: { pontos: PontoFaturamento[] }) {
  const dadosGrafico = pontos.map((ponto) => ({
    value: ponto.faturamento,
    label: rotuloData(ponto.data),
  }));
  const valorMaximo = Math.max(...dadosGrafico.map((ponto) => ponto.value), 0);
  const maximoEixoY = calcularEscalaEixoY(valorMaximo);
  const secoesEixoY = maximoEixoY / 200;
  const larguraRotulosY = Math.max(
    48,
    Math.min(74, rotuloValorEixo(String(maximoEixoY)).length * 6)
  );

  return (
    <View className="rounded-2xl bg-white p-4 shadow-sm">
      <Text className="text-xs font-semibold uppercase text-gray-400">Faturamento — últimos 30 dias</Text>

      {dadosGrafico.length === 0 ? (
        <Text className="mt-4 text-center text-sm text-gray-500">Sem dados no período.</Text>
      ) : (
        <View className="mt-3 items-center">
          <LineChart
            data={dadosGrafico}
            height={160}
            color="#B30000"
            thickness={2}
            startFillColor="#FCA5A5"
            endFillColor="#FFFFFF"
            startOpacity={0.4}
            endOpacity={0.05}
            areaChart
            hideDataPoints
            hideRules
            xAxisColor="#E5E7EB"
            yAxisColor="#E5E7EB"
            yAxisTextStyle={{ color: '#9CA3AF', fontSize: 10 }}
            xAxisLabelTextStyle={{ color: '#9CA3AF', fontSize: 9 }}
            noOfSections={secoesEixoY}
            stepValue={200}
            maxValue={maximoEixoY}
            spacing={Math.max(18, 280 / dadosGrafico.length)}
            initialSpacing={10}
            yAxisLabelWidth={larguraRotulosY}
            formatYLabel={rotuloValorEixo}
          />
        </View>
      )}
    </View>
  );
}
