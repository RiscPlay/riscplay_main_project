function sdram_ctrl(sdram_mem){
    const op_write = 1;  
    const op_read = 0;  

    let buffer_write=new Uint32Array(64);
    let buffer_read=new Uint32Array(64);

    let extractDmaCommand= (cmd)=> {
        cmd = cmd >>> 0; // força unsigned 32 bits
        return {
            op:         (cmd >>> 0)  & 0x3,     // bits [1:0]
            len:        (cmd >>> 2)  & 0x7F,    // bits [8:2]
            sdram_addr: (cmd >>> 9)  & 0x7FFFFF // bits [31:9]
        };
    }
    return{
        set(addr,v){
            if(addr>=0x602000){
                let addr_buffer=addr-0x602000;
                buffer_write[addr_buffer]=v;
            }
            else if(addr==0x600000){
                let cmd=extractDmaCommand(v);
                if(cmd.op==op_write){
                    for(let i=0;i<cmd.len;i++){
                        sdram_mem[i+cmd.sdram_addr]=buffer_write[i];
                    }
                }
                else if (cmd.op==op_read){
                    for(let i=0;i<cmd.len;i++){
                        buffer_read[i]=sdram_mem[i+cmd.sdram_addr];
                    }
                }
            }
        },
        get(addr){
            if(addr>=0x602000){
                let addr_buffer=addr-0x602000;
                return buffer_read[addr_buffer];
            }
            return 0;
        }
    }
}