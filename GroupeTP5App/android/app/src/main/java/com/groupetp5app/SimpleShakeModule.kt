package com.groupetp5app

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import kotlin.math.sqrt

class SimpleShakeModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), SensorEventListener {

  private val sensorManager =
    reactContext.getSystemService(Context.SENSOR_SERVICE) as SensorManager
  private val accelerometer = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
  private var lastShakeTime = 0L
  private var isListening = false

  override fun getName(): String = "SimpleShake"

  @ReactMethod
  fun startListening() {
    if (isListening || accelerometer == null) {
      return
    }

    sensorManager.registerListener(this, accelerometer, SensorManager.SENSOR_DELAY_UI)
    isListening = true
  }

  @ReactMethod
  fun stopListening() {
    if (!isListening) {
      return
    }

    sensorManager.unregisterListener(this)
    isListening = false
  }

  @ReactMethod
  fun addListener(eventName: String) {
  }

  @ReactMethod
  fun removeListeners(count: Int) {
  }

  override fun onSensorChanged(event: SensorEvent?) {
    val sensorEvent = event ?: return
    val x = sensorEvent.values[0]
    val y = sensorEvent.values[1]
    val z = sensorEvent.values[2]
    val gForce = sqrt((x * x + y * y + z * z).toDouble()) / SensorManager.GRAVITY_EARTH
    val now = System.currentTimeMillis()

    if (gForce > 2.7 && now - lastShakeTime > 700) {
      lastShakeTime = now
      sendShakeEvent()
    }
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
  }

  private fun sendShakeEvent() {
    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("onShake", Arguments.createMap())
  }
}
