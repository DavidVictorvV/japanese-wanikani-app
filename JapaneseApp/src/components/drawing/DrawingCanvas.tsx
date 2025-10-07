import React, { useRef, useState } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { DrawingPoint, Stroke, DrawingData } from '../../types';

interface DrawingCanvasProps {
  onDrawingComplete: (drawingData: DrawingData) => void;
  character: string;
  width?: number;
  height?: number;
}

const { width: screenWidth } = Dimensions.get('window');
const defaultSize = screenWidth * 0.8;

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({
  onDrawingComplete,
  character,
  width = defaultSize,
  height = defaultSize,
}) => {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<DrawingPoint[]>([]);
  const pathRef = useRef<string>('');

  const onGestureEvent = (event: any) => {
    const { x, y } = event.nativeEvent;
    const point: DrawingPoint = {
      x,
      y,
      timestamp: Date.now(),
    };

    setCurrentStroke(prev => [...prev, point]);

    // Build SVG path
    if (currentStroke.length === 0) {
      pathRef.current = `M${x},${y}`;
    } else {
      pathRef.current += ` L${x},${y}`;
    }
  };

  const onHandlerStateChange = (event: any) => {
    if (event.nativeEvent.state === State.END) {
      if (currentStroke.length > 0) {
        const newStroke: Stroke = {
          points: currentStroke,
          completed: true,
        };

        const updatedStrokes = [...strokes, newStroke];
        setStrokes(updatedStrokes);
        setCurrentStroke([]);
        pathRef.current = '';

        // Call completion callback
        const drawingData: DrawingData = {
          strokes: updatedStrokes,
          character,
        };
        onDrawingComplete(drawingData);
      }
    }
  };

  const createPath = (stroke: Stroke): string => {
    if (stroke.points.length === 0) return '';

    let path = `M${stroke.points[0].x},${stroke.points[0].y}`;
    for (let i = 1; i < stroke.points.length; i++) {
      path += ` L${stroke.points[i].x},${stroke.points[i].y}`;
    }
    return path;
  };

  const clearDrawing = () => {
    setStrokes([]);
    setCurrentStroke([]);
    pathRef.current = '';
  };

  return (
    <View style={[styles.container, { width, height }]}>
      <PanGestureHandler
        onGestureEvent={onGestureEvent}
        onHandlerStateChange={onHandlerStateChange}
      >
        <View style={styles.canvas}>
          <Svg width={width} height={height} style={styles.svg}>
            {strokes.map((stroke, index) => (
              <Path
                key={index}
                d={createPath(stroke)}
                stroke="#000"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
            {currentStroke.length > 0 && (
              <Path
                d={pathRef.current}
                stroke="#000"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            )}
          </Svg>
        </View>
      </PanGestureHandler>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#ccc',
    borderRadius: 8,
  },
  canvas: {
    flex: 1,
  },
  svg: {
    backgroundColor: 'transparent',
  },
});