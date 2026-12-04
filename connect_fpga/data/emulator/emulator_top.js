/*
import { centisecond_count } from './centisecond_count.js';
import { pixel_generator } from './pixel_generator.js';
import { mapper } from './mapper.js';
import { rv32im } from './rv32im.js';
import { memory_ctrl } from  './memory_ctrl.js'
import { ppu } from  './ppu.js'
import { sdram_ctrl } from  './sdram_ctrl.js'
*/
function hexToUint32Array(hex) {
  if (typeof hex !== "string") throw new TypeError("espera uma string de caracteres hex");
  hex = hex.replace(/[^0-9a-fA-F]/g, ""); // remove espaços/underscores/etc.
  if (hex.length % 2 !== 0) throw new Error("quantidade ímpar de dígitos hex");
  // se não for múltiplo de 8 (1 word), zera à esquerda para completar
  if (hex.length % 8 !== 0) hex = hex.padStart(Math.ceil(hex.length / 8) * 8, "0");

  const out = new Uint32Array(hex.length / 8);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.substring(i * 8, i * 8 + 8), 16) >>> 0;
  }
  return out;
}
function hexToNumber(hex) {
  if (typeof hex !== "string") throw new TypeError("expected a hex string");
  hex = hex.replace(/[^0-9a-fA-F]/g, "");
  if (hex.length === 0) throw new Error("empty hex string");
  if (hex.length > 8) throw new RangeError("hex string longer than 4 bytes (8 digits)");
  return parseInt(hex, 16) >>> 0;
}
function uint32ToUint8Array(value) {
  if (typeof value !== "number" || !Number.isInteger(value)) throw new TypeError("expected an integer");
  value = value >>> 0; // garante unsigned 32 bits
  const out = new Uint8Array(4);
  out[0] = (value >>> 24) & 0xFF;
  out[1] = (value >>> 16) & 0xFF;
  out[2] = (value >>> 8) & 0xFF;
  out[3] = value & 0xFF;
  return out;
}
function emulator_top(){
    let sdram=new Uint32Array(2097152);
    let sram=new Uint32Array(8192);
    let sdram_ctrl_ins=sdram_ctrl(sdram);
    let ppu_ins=ppu(sdram);
    let ppu_sprite_mem={
        get(addr){ return ppu_ins.get__sprite_pixel(addr)},
        set(addr,v){return ppu_ins.set__sprite_pixel(addr,v>>>0)}
    };
    let ppu_collsion_group_mem={
        get(addr){return ppu_ins.get__collsion_group(addr)}
    };
    let mem_ctrl_cpu={
        reset_cpu: false,
        function_to_call_when_reset_happened: ()=>{},
        get(addr){ 
            return 0
        },
        set(addr,v){
            if(addr==0){
                if(v>0){
                    this.function_to_call_when_reset_happened();
                    this.reset_cpu=true;
                }
                else{
                    this.reset_cpu=false;
                }
            }
        },
        is_reset_cpu(){
            return this.reset_cpu;
        },
        set_function_to_call_when_reset_happened(functocall){
            this.function_to_call_when_reset_happened=functocall;
        }

    };
    var ps2_ctrl__inst0=ps2_ctrl()
    let mem_ps2_ctrl ={
        get(addr){ return ps2_ctrl__inst0.get_ps2_buttons_uint32()>>>0},
        set(addr,v){}
    };
    let mem_centisecond_count_inst= centisecond_count();
    mem_centisecond_count_inst.reset();
    let pixel_generator_ins=pixel_generator(sdram)
    let mapper_ins=mapper(sram,mem_ctrl_cpu,mem_ps2_ctrl,mem_centisecond_count_inst, ppu_collsion_group_mem, ppu_sprite_mem,sdram_ctrl_ins);
    let rv32im__ins =rv32im(memory_ctrl(mapper_ins),ppu_ins.send_cmd,pixel_generator_ins.set_sdram_addr, mem_ctrl_cpu.is_reset_cpu);
    mem_ctrl_cpu.set_function_to_call_when_reset_happened(rv32im__ins.reset);
    var send_data= (addr__hex,data__hex)=>{
        let data=hexToUint32Array(data__hex);
        let addr=hexToNumber(addr__hex)>>>0;
        for(let i=0;i<data.length;i++){
            mapper_ins.set((addr+i)>>>0,data[i]);
        }
    }
    var get_data= (addr__hex,length)=>{
        let addr=hexToNumber(addr__hex)>>>0;
        let ret= new Uint8Array(length);
        for(let i=0;i<((length/4)>>>0);i++){
            let data_temp=uint32ToUint8Array(mapper_ins.get((addr+i)>>>0));
            for(let j=0;j<data_temp.length;j++){
                ret[i*4+j]=data_temp[j];
            }
        }
        return ret;
    }
    let set_html_canvas= (canvas_element)=>{
        pixel_generator_ins.set_html_canvas(canvas_element);
        ps2_ctrl__inst0.set_canvas(canvas_element)
    };
    let run_processor_n_cycles=rv32im__ins.run
    return {send_data,get_data,set_html_canvas,run_processor_n_cycles};
}