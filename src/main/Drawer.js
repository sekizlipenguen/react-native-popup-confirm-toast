import React, {Component} from 'react';
import {Animated, Easing, Platform, StyleSheet, TouchableWithoutFeedback, View} from 'react-native';

import {SafeAreaProvider, useOverlayInsets, ZERO_INSETS} from './shared/safeArea';
import {getPanelInsets} from './shared/viewport';

function DrawerPanel({children, position, width, height, extent, style}) {
  const insets = useOverlayInsets();
  const padding = Platform.OS === 'ios'
    ? getPanelInsets(insets || ZERO_INSETS, position, width, height, extent)
    : null;
  return <Animated.View style={[styles.drawer, style, padding]}>{children}</Animated.View>;
}

const defaultBackgroundColor = 'rgba(0, 0, 0, 0.5)';
const defaultDrawerColor = '#ffffff';
const defaultPosition = 'left';

class Drawer extends Component {
  static drawerInstance;

  constructor(props) {
    super(props);

    this.defaultState = {
      backgroundColor: defaultBackgroundColor,
      drawerColor: defaultDrawerColor,
      position: defaultPosition,
      drawerWidth: null,
      starting: false,
      component: null,
      onOpen: false,
      onOpenComplete: false,
      onClose: false,
      onCloseComplete: false,
      duration: 300,
      backdropPressToClose: true,
    };

    this.state = {
      ...this.defaultState,
      width: 0,
      height: 0,
      drawerPosition: new Animated.Value(1),
      opacity: new Animated.Value(0),
    };
  }

  static show({...config}) {
    this.drawerInstance.start(config);
  }

  static hide() {
    this.drawerInstance.hideDrawer();
  }

  onLayout = ({nativeEvent: {layout: {width, height}}}) => {
    if (width !== this.state.width || height !== this.state.height) {
      this.setState({width, height});
    }
  };

  start({...config}) {
    if (this.state.starting) {
      return;
    }

    this.setState({
      ...this.defaultState,
      backgroundColor: config.backgroundColor || defaultBackgroundColor,
      drawerColor: config.drawerColor || defaultDrawerColor,
      position: config.position || defaultPosition,
      drawerWidth: config.drawerWidth || null,
      component: config.component || null,
      onOpen: config.onOpen || false,
      onOpenComplete: config.onOpenComplete || false,
      onClose: config.onClose || false,
      onCloseComplete: config.onCloseComplete || false,
      duration: config.duration || 300,
      backdropPressToClose: typeof config.backdropPressToClose !== 'undefined' ? config.backdropPressToClose : true,
      starting: true,
    }, () => {
      if (typeof this.state.onOpen === 'function') {
        this.state.onOpen();
      }
      this.runStart();
    });
  }

  runStart() {
    const {duration, opacity, drawerPosition} = this.state;

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        useNativeDriver: true,
        easing: Easing.ease,
      }),
      Animated.timing(drawerPosition, {
        toValue: 0,
        duration,
        useNativeDriver: true,
        easing: Easing.ease,
      }),
    ]).start(() => {
      if (typeof this.state.onOpenComplete === 'function') {
        this.state.onOpenComplete();
      }
    });
  }

  hideDrawer() {
    if (!this.state.starting) {
      return;
    }

    if (typeof this.state.onClose === 'function') {
      this.state.onClose();
    }

    const {duration, onCloseComplete} = this.state;

    Animated.parallel([
      Animated.timing(this.state.drawerPosition, {
        toValue: 1,
        duration: duration,
        useNativeDriver: true,
        easing: Easing.ease,
      }),
      Animated.timing(this.state.opacity, {
        toValue: 0,
        duration: duration,
        useNativeDriver: true,
        easing: Easing.ease,
      }),
    ]).start(() => {
      this.setState({
        ...this.defaultState,
        drawerPosition: new Animated.Value(1),
        opacity: new Animated.Value(0),
      }, () => {
        if (onCloseComplete && typeof onCloseComplete === 'function') {
          onCloseComplete();
        }
      });
    });
  }

  render() {
    const {
      backgroundColor, drawerColor, drawerPosition, drawerWidth, width, height,
      position, component: DrawerComponent, starting, backdropPressToClose, opacity,
    } = this.state;
    const horizontal = position === 'left' || position === 'right';
    const extent = Math.min(horizontal ? width : height, drawerWidth || width * 0.8);
    const travel = position === 'left' || position === 'top' ? -extent : extent;
    const progress = drawerPosition.interpolate({inputRange: [0, 1], outputRange: [0, travel]});
    const panelStyle = {
      backgroundColor: drawerColor,
      [position]: 0,
      ...(horizontal ? {top: 0, bottom: 0, width: extent} : {left: 0, right: 0, height: extent}),
      transform: [horizontal ? {translateX: progress} : {translateY: progress}],
    };

    return (
      <View
        pointerEvents={starting ? 'auto' : 'none'}
        style={styles.container}
        onLayout={this.onLayout}
      >
        {starting ? (
          <SafeAreaProvider pointerEvents="box-none">
            <Animated.View style={[StyleSheet.absoluteFill, {backgroundColor, opacity}]}>
              <TouchableWithoutFeedback
                onPress={() => {
                  if (backdropPressToClose) {
                    this.hideDrawer();
                  }
                }}
              >
                <View style={styles.backdrop} />
              </TouchableWithoutFeedback>
              <DrawerPanel position={position} width={width} height={height} extent={extent} style={panelStyle}>
                {DrawerComponent && <DrawerComponent onClose={() => this.hideDrawer()} />}
              </DrawerPanel>
            </Animated.View>
          </SafeAreaProvider>
        ) : null}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 99998,
  },
  backdrop: {
    width: '100%',
    height: '100%',
  },
  drawer: {
    position: 'absolute',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});

export default Drawer;
