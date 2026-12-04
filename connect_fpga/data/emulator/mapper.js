function mapper(ram,mem_ctrl_cpu,mem_ps2_ctrl,mem_centisecond_count, ppu_collsion_group_mem, ppu_sprite_mem, sdram_ctrl){
    return {
        get(addr){
            if(addr>=0x20000000){
                return ram[addr-0x20000000];
            }
            else if(addr>=0x10000000){
                return sdram_ctrl.get(addr-0x10000000)>>>0;
            }
            else if(addr>=0x4000000){
                return ppu_collsion_group_mem.get(0);
            }
            else if(addr>=0x2000000){
                return (ppu_sprite_mem.get(addr-0x2000000)&0xff) >>>0;
            }

            else if(addr>=0x100){
                return mem_ctrl_cpu.get(addr-0x100);
            }
            else if(addr==0x3){
                return mem_ps2_ctrl.get(0)
            }
            else if(addr==0x0){
                return mem_centisecond_count.get(0)
            }
        },
        set(addr,v){
            if(addr>=0x20000000){
                ram[addr-0x20000000]=v;
            }
            else if(addr>=0x10000000){
                return sdram_ctrl.set(addr-0x10000000,v);
            }
            else if(addr>=0x2000000){
                ppu_sprite_mem.set(addr-0x2000000,(v>>>0)&0xff);
            }
            else if(addr>=0x100){
                mem_ctrl_cpu.set(addr-0x100,v);
            }
        }
    }
}