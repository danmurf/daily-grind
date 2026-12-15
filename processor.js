import { Synth } from './synth.js?v=4'

class Radio extends AudioWorkletProcessor {
  constructor({ processorOptions }) {
    super()
    this.synth = new Synth(sampleRate, processorOptions.station, (station) =>
      this.port.postMessage(station),
    )
    this.synth.set(processorOptions.settings)
    this.port.onmessage = ({ data }) => this.synth.set(data)
  }
  process(_, outputs) {
    this.synth.render(outputs[0][0], outputs[0][1])
    return true
  }
}
registerProcessor('radio', Radio)
