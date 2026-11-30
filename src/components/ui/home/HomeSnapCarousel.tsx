import { FlatList, StyleSheet, View } from 'react-native';

/** 12 px de chaque côté : 24 px visibles entre deux cartes au glissement. */
export const SNAP_GUTTER = 12;

interface HomeSnapCarouselProps<T> {
  data: T[];
  pageWidth: number;
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  listRef?: React.RefObject<FlatList<T> | null>;
  keyExtractor: (item: T, index: number) => string;
  renderCard: (item: T) => React.ReactNode;
}

export function HomeSnapCarousel<T>({
  data,
  pageWidth,
  onChangeIndex,
  listRef,
  keyExtractor,
  renderCard,
}: HomeSnapCarouselProps<T>) {
  return (
    <FlatList
      ref={listRef}
      horizontal
      data={data}
      keyExtractor={keyExtractor}
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={pageWidth}
      snapToAlignment="start"
      disableIntervalMomentum
      onScrollToIndexFailed={(info) => {
        listRef?.current?.scrollToOffset({ offset: info.index * pageWidth, animated: true });
      }}
      getItemLayout={(_, index) => ({
        index,
        length: pageWidth,
        offset: pageWidth * index,
      })}
      onMomentumScrollEnd={(event) => {
        if (pageWidth <= 0) return;
        const idx = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
        onChangeIndex(Math.max(0, Math.min(idx, data.length - 1)));
      }}
      renderItem={({ item }) => (
        <View style={[styles.page, { width: pageWidth }]}>{renderCard(item)}</View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: SNAP_GUTTER,
  },
});
