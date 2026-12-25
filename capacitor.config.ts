import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId:'com.isekailife.game',
  appName:'Isekai Life',
  webDir:'dist',
  backgroundColor:'#15121c',
  plugins:{
    SplashScreen:{backgroundColor:'#15121c',launchAutoHide:true},
    StatusBar:{backgroundColor:'#15121c',style:'DARK'},
  },
}
export default config
