/* eslint-disable react-native/no-inline-styles */
import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions, Animated, Easing } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

const { width, height } = Dimensions.get('window');
const PATTERN_SIZE = 200;

// SVG representation of the star pattern
// Source asset: assets/star_pattern.svg
const StarPattern = () => (
    <Svg width={PATTERN_SIZE} height={PATTERN_SIZE} viewBox={`0 0 ${PATTERN_SIZE} ${PATTERN_SIZE}`}>
        <Rect x="20" y="30" width="2" height="2" fill="#eeeeee" opacity="0.8" />
        <Rect x="40" y="70" width="2" height="2" fill="#ffffff" opacity="0.9" />
        <Rect x="50" y="160" width="2" height="2" fill="#dddddd" opacity="0.7" />
        <Rect x="90" y="40" width="2" height="2" fill="#ffffff" />
        <Rect x="130" y="80" width="2" height="2" fill="#ffffff" opacity="0.8" />
        <Rect x="160" y="120" width="2" height="2" fill="#ffffff" opacity="0.6" />
    </Svg>
);

export default function StarBackground() {
    // Pure JS Animation using Native Driver for performance
    const translateY = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        translateY.setValue(0);

        Animated.loop(
            Animated.timing(translateY, {
                toValue: -PATTERN_SIZE,
                duration: 10000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        ).start();
    }, [translateY]);

    const cols = Math.ceil(width / PATTERN_SIZE);
    const rows = Math.ceil(height / PATTERN_SIZE) + 1;

    return (
        <View style={styles.container} pointerEvents="none">
            <Animated.View
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    width: cols * PATTERN_SIZE,
                    height: rows * PATTERN_SIZE,
                    transform: [{ translateY }]
                }}
            >
                {Array.from({ length: rows * cols }).map((_, i) => (
                    <View key={i} style={{ width: PATTERN_SIZE, height: PATTERN_SIZE }}>
                        <StarPattern />
                    </View>
                ))}
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        overflow: 'hidden',
    },
});
