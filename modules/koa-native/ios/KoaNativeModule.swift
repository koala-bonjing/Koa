import ExpoModulesCore

/**
 * Safe iOS stub so shared React Native UI adapts cleanly via capability flags.
 * Apple prohibits indefinite screen-on foreground services and cross-app overlays.
 */
public class KoaNativeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("KoaNative")

    Events("onTick", "onBlinkDue", "onEyeBreakDue", "onBreakReset")

    Function("getCapabilities") {
      return [
        "canTrackScreenOn": false,
        "canShowOverlay": false
      ]
    }

    Function("startMonitoring") { () -> Bool in
      return false
    }

    Function("stopMonitoring") { () -> Bool in
      return false
    }

    Function("updateConfig") { (_ options: [String: Any?]) in
      // No-op on iOS
    }

    Function("resetSessionTimers") {
      // No-op on iOS
    }

    Function("simulateAddMinutes") { (_ minutes: Int) in
      // No-op on iOS
    }

    Function("getSnapshot") { () -> [String: Any]? in
      return nil
    }
  }
}
