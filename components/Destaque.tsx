import React, { useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  ImageBackground,
  Linking,
  Pressable,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { Servico } from '../types';
import { getImagemServico, IMAGEM_PADRAO } from '../constants/imagensServicos';
import { formatarPreco } from '../utils';

const { width } = Dimensions.get('window');
const LARGURA_CARD = width - 40;
const WHATSAPP_URL = 'https://wa.me/5511966594782';
const INSTAGRAM_URL = 'https://www.instagram.com/rick_estetica_automotiva/';

type Slide =
  | { id: 'destaque'; tipo: 'destaque' }
  | { id: 'whatsapp' | 'instagram'; tipo: 'social' };

type DestaqueProps = {
  servico: Servico | null;
};

export function Destaque({ servico }: DestaqueProps) {
  const [indiceAtual, setIndiceAtual] = useState(0);
  const listaRef = useRef<FlatList<Slide>>(null);

  const slides = useMemo<Slide[]>(() => [
    { id: 'destaque', tipo: 'destaque' },
    { id: 'whatsapp', tipo: 'social' },
    { id: 'instagram', tipo: 'social' },
  ], []);

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: Array<{ index: number | null }> }) => {
    if (viewableItems.length > 0 && viewableItems[0].index !== null) {
      setIndiceAtual(viewableItems[0].index);
    }
  }).current;

  const abrirServico = (servico: Servico) => {
    router.push({ pathname: '/servicos/[servicoId]', params: { servicoId: String(servico.id) } });
  };

  const abrirLink = (url: string) => {
    Linking.openURL(url).catch(() => undefined);
  };

  return (
    <View className="w-full px-5">
      <FlatList
        ref={listaRef}
        data={slides}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        snapToAlignment="center"
        decelerationRate="fast"
        contentContainerStyle={{ gap: 14 }}
        viewabilityConfig={viewabilityConfig}
        onViewableItemsChanged={onViewableItemsChanged}
        getItemLayout={(_, index) => ({ length: LARGURA_CARD + 14, offset: (LARGURA_CARD + 14) * index, index })}
        onScrollToIndexFailed={({ index }) => {
          setTimeout(() => listaRef.current?.scrollToIndex({ index, animated: true }), 100);
        }}
        renderItem={({ item }) => {
          if (item.tipo === 'destaque') {
            if (!servico) {
              return (
                <View style={{ width: LARGURA_CARD }} className="mr-0 h-[213px] items-center justify-center overflow-hidden rounded-xl bg-gray-800">
                  <Text className="text-xl font-bold text-white">Serviços em destaque</Text>
                  <Text className="mt-2 text-sm text-white/80">Os serviços mais agendados aparecerão aqui.</Text>
                </View>
              );
            }
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ver serviço em destaque: ${servico.nome}`}
                onPress={() => abrirServico(servico)}
                style={{ width: LARGURA_CARD }}
                className="mr-0 h-[213px] overflow-hidden rounded-xl bg-gray-900 shadow"
              >
                <ImageBackground
                  source={getImagemServico(servico.nome) ?? IMAGEM_PADRAO}
                  resizeMode="cover"
                  className="flex-1 justify-end"
                >
                  <View className="absolute inset-0 bg-black/50" />
                  <View className="p-5">
                    <Text numberOfLines={2} className="text-2xl font-bold text-white">
                      {servico.nome}
                    </Text>
                    <View className="mt-3 flex-row items-center justify-between">
                      <Text className="text-sm font-semibold text-white">Conheça o serviço</Text>
                      <Text className="text-sm font-semibold text-white">A partir de {formatarPreco(servico.preco)}</Text>
                    </View>
                  </View>
                </ImageBackground>
              </Pressable>
            );
          }

          const whatsapp = item.id === 'whatsapp';
          const cor = whatsapp ? '#168A4A' : '#9B2C72';
          return (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={whatsapp ? 'Abrir conversa no WhatsApp do gerente' : 'Abrir Instagram da estética'}
              onPress={() => abrirLink(whatsapp ? WHATSAPP_URL : INSTAGRAM_URL)}
              style={{ width: LARGURA_CARD }}
              className="mr-0 h-[213px] overflow-hidden rounded-xl shadow"
            >
              <ImageBackground source={IMAGEM_PADRAO} resizeMode="cover" className="flex-1 items-center justify-center">
                <View style={{ backgroundColor: `${cor}D9` }} className="absolute inset-0" />
                <Ionicons name={whatsapp ? 'logo-whatsapp' : 'logo-instagram'} size={52} color="white" />
                <Text className="mt-2 text-2xl font-bold text-white">
                  {whatsapp ? 'Fale pelo WhatsApp' : 'Siga no Instagram'}
                </Text>
                <Text className="mt-1 text-sm font-medium text-white/95">
                  {whatsapp ? 'Tire suas dúvidas com o gerente' : '@rick_estetica_automotiva'}
                </Text>
              </ImageBackground>
            </Pressable>
          );
        }}
      />

      <View className="mt-2 flex-row items-center justify-center gap-1.5">
        {slides.map((item, index) => (
          <View
            key={item.id}
            className={`h-2 w-2 rounded-full ${index === indiceAtual ? 'bg-red-700' : 'bg-gray-300'}`}
          />
        ))}
      </View>
    </View>
  );
}
