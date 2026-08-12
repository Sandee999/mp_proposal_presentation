import { useState } from 'react'
import OptionWheel from '@/components/OptionWheel'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div className="w-full h-screen bg-gradient-to-b from-[#1e1e1e] to-[#121212]">
      <section className="flex flex-col items-center justify-center min-h-screen text-white">
        <div className="h-[500px] w-[400px] self-start">
          <OptionWheel
            items={['Ambient', 'House', 'Techno', 'Jazz', 'Lo-Fi', 'Synthwave']}
            defaultSelected={2}
            textColor="#a6a6a6"
            activeColor="#ffffff"
            side="left"
            fontSize={2}
            spacing={1.4}
            curve={2}
            tilt={13}
            blur={2}
            fade={0.25}
            smoothing={200}
            inset={80}
            loop={false}
            draggable
            soundUrl="/assets/sounds/click-soft.mp3"
            soundVolume={0.5}
            onChange={(index, item) => console.log(index, item)}
          />
        </div>
      </section>
    </div>
  )
}

export default App
