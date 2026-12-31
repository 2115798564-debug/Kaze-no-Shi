import { defineConfig } from 'vite'

export default defineConfig({
  optimizeDeps:{include:[
    'three','postprocessing','simplex-noise',
    'three/addons/loaders/GLTFLoader.js','three/addons/loaders/RGBELoader.js','three/addons/loaders/DRACOLoader.js',
    'three/addons/utils/BufferGeometryUtils.js','three/addons/geometries/RoundedBoxGeometry.js'
  ]},
  build:{
    target:'es2022',
    chunkSizeWarningLimit:850,
    rollupOptions:{output:{
      onlyExplicitManualChunks:true,
      manualChunks(id){
        if(id.includes('/node_modules/three/'))return 'three'
        if(id.includes('/node_modules/postprocessing/'))return 'postprocessing'
        if(id.endsWith('/src/world/visitors.ts'))return 'visitors'
        if(/\/src\/world\/(rail|railKit)\.ts$/.test(id))return 'railway'
        if(/\/src\/world\/(craft|shrine)\.ts$/.test(id))return 'architecture'
        if(/\/src\/world\/(town|hillside)\.ts$/.test(id))return 'town'
        if(id.includes('/src/scenes/'))return 'scene-'+id.split('/').pop()!.replace('.ts','')
      }
    }}
  }
})
