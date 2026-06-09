import { useCallback, useRef, useState } from 'react'
import {
  FlatList,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

const ITEM_HEIGHT = 40
const VISIBLE_COUNT = 5
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

function daysInMonth(month: number, year: number): number {
  return new Date(year, month + 1, 0).getDate()
}

function range(start: number, end: number): number[] {
  const arr: number[] = []
  for (let i = start; i <= end; i++) arr.push(i)
  return arr
}

interface DateWheelProps {
  value: string // ISO date string YYYY-MM-DD
  onChange: (iso: string) => void
}

export function DateWheel({ value, onChange }: DateWheelProps) {
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  const year = y
  const month = m - 1 // 0-based
  const day = d

  const currentYear = new Date().getFullYear()
  const years = range(currentYear - 2, currentYear)
  const days = range(1, daysInMonth(month, year))

  const clampDay = useCallback(
    (newMonth: number, newYear: number, currentDay: number) => {
      const max = daysInMonth(newMonth, newYear)
      return Math.min(currentDay, max)
    },
    [],
  )

  const emit = useCallback(
    (newYear: number, newMonth: number, newDay: number) => {
      const clamped = clampDay(newMonth, newYear, newDay)
      const iso = `${newYear}-${String(newMonth + 1).padStart(2, '0')}-${String(clamped).padStart(2, '0')}`
      onChange(iso)
    },
    [onChange, clampDay],
  )

  return (
    <View style={styles.container}>
      <WheelColumn
        data={MONTHS}
        selectedIndex={month}
        onSelect={(i) => emit(year, i, day)}
        keyPrefix="month"
      />
      <WheelColumn
        data={days.map(String)}
        selectedIndex={day - 1}
        onSelect={(i) => emit(year, month, i + 1)}
        keyPrefix="day"
      />
      <WheelColumn
        data={years.map(String)}
        selectedIndex={years.indexOf(year)}
        onSelect={(i) => emit(years[i], month, day)}
        keyPrefix="year"
      />
    </View>
  )
}

interface WheelColumnProps {
  data: string[]
  selectedIndex: number
  onSelect: (index: number) => void
  keyPrefix: string
}

function WheelColumn({ data, selectedIndex, onSelect, keyPrefix }: WheelColumnProps) {
  const listRef = useRef<FlatList<string>>(null)
  const [settling, setSettling] = useState(false)

  // Pad data with empty items for top/bottom spacing
  const padCount = Math.floor(VISIBLE_COUNT / 2)
  const paddedData = [
    ...Array.from<string>({ length: padCount }).fill(''),
    ...data,
    ...Array.from<string>({ length: padCount }).fill(''),
  ]

  const onMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = e.nativeEvent.contentOffset.y
      const idx = Math.round(offsetY / ITEM_HEIGHT)
      const clamped = Math.max(0, Math.min(idx, data.length - 1))
      setSettling(false)
      onSelect(clamped)
    },
    [data.length, onSelect],
  )

  const onScrollBegin = useCallback(() => setSettling(true), [])

  const getItemLayout = useCallback(
    (_: unknown, index: number) => ({
      length: ITEM_HEIGHT,
      offset: ITEM_HEIGHT * index,
      index,
    }),
    [],
  )

  return (
    <View style={styles.column}>
      <View style={styles.highlight} pointerEvents="none" />
      <FlatList
        ref={listRef}
        data={paddedData}
        keyExtractor={(item, i) => `${keyPrefix}-${i}-${item}`}
        renderItem={({ item, index }) => {
          const realIdx = index - padCount
          const isSelected = realIdx === selectedIndex && !settling
          return (
            <View style={styles.cell}>
              <Text
                style={[
                  styles.cellText,
                  isSelected && styles.cellTextSelected,
                ]}
              >
                {item}
              </Text>
            </View>
          )
        }}
        getItemLayout={getItemLayout}
        initialScrollIndex={selectedIndex}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        onScrollBeginDrag={onScrollBegin}
        style={{ height: WHEEL_HEIGHT }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: colors.cardSoft,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    overflow: 'hidden',
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
  column: {
    flex: 1,
    height: WHEEL_HEIGHT,
    position: 'relative',
  },
  highlight: {
    position: 'absolute',
    top: ITEM_HEIGHT * Math.floor(VISIBLE_COUNT / 2),
    left: 4,
    right: 4,
    height: ITEM_HEIGHT,
    backgroundColor: colors.brandLight,
    borderRadius: radius.button,
    zIndex: -1,
  },
  cell: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cellText: {
    fontSize: fontSize.bodyLg,
    color: colors.text3,
    fontWeight: fontWeight.medium as '500',
  },
  cellTextSelected: {
    color: colors.brand,
    fontWeight: fontWeight.bold as '700',
  },
})
