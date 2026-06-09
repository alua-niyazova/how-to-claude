import Svg, { Path, Circle } from 'react-native-svg'
import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

interface Point { label: string; value: number }
interface SparklineProps {
  data: Point[]
  height?: number
  color?: string
}

export function Sparkline({ data, height = 100, color = colors.brand }: SparklineProps) {
  const max = Math.max(1, ...data.map((p) => p.value))
  const width = 320
  const padX = 12
  const padY = 8
  const usableW = width - padX * 2
  const usableH = height - padY * 2

  const points = data.map((p, i) => {
    const x = padX + (i / Math.max(1, data.length - 1)) * usableW
    const y = padY + usableH - (p.value / max) * usableH
    return { x, y, ...p }
  })

  const path =
    points.length === 0
      ? ''
      : points.reduce((acc, pt, i) => (i === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`), '')

  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Path d={path} stroke={color} strokeWidth={2} fill="none" />
        {points.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={3} fill={color} />)}
      </Svg>
      <View style={styles.labels}>
        {data.map((p, i) => <Text key={i} style={styles.label}>{p.label}</Text>)}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs, paddingHorizontal: 12 },
  label: { fontSize: fontSize.eyebrow, fontWeight: fontWeight.semibold as '600', color: colors.text3 },
})
