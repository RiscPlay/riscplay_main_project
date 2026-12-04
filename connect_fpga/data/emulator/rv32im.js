
function rv32im(memory_ctrl_ins, send_cmd_to_ppu, set_addr_to_frame_buffer,is_reset_cpu) {

    
        let reg = new Int32Array(32);

        
        
        let pc = (0x80000000)>>>0;

        let state = 0;
        let instruction = 0;

        let opcode = 0;
        let funct3 = 0;
        let funct7 = 0;

        let rs1 = 0;
        let rs2 = 0;
        let rd = 0;

        let imm = 0;

        let running = false;
        let halted = false;
    
    // =====================================================
    // RV32I: OP-IMM
    // =====================================================

    const opIMM =() => {

        const a = reg[rs1];
        let r = 0;

        switch (funct3) {

            case 0:{ r = a + imm; break;}
            case 2:{ r = a < imm ? 1 : 0; break;}
            case 3:{ r = (a >>> 0) < (imm >>> 0) ? 1 : 0; break;}
            case 4:{ r = a ^ imm; break;}
            case 6:{ r = a | imm; break;}
            case 7:{ r = a & imm; break;}

            case 1:{
                if (funct7 !== 0) throw new Error("Invalid SLLI");
                r = a << (imm & 31);
                break;
            }
            case 5:{
                if (funct7 === 0)
                    r = a >>> (imm & 31);
                else if (funct7 === 0x20)
                    r = a >> (imm & 31);
                else throw new Error("Invalid SRLI/SRAI");
                break;
            }
            default: {throw new Error("Invalid OP-IMM"); break;}
        }

        reg[rd] = r | 0;
    }

    // =====================================================
    // RV32I + RV32M: OP
    // =====================================================

    const opALU =() => {

        const a = reg[rs1];
        const b = reg[rs2];

        let r = 0;

        if (funct7 === 1) {

            switch (funct3) {

                case 0:{ r = Math.imul(a, b); break;}

                case 1:{
                    r = Number(BigInt.asIntN(
                        32,
                        (BigInt(a) * BigInt(b)) >> 32n
                    ));
                    break;
                }
                case 2:{
                    r = Number(BigInt.asIntN(
                        32,
                        (BigInt(a) * BigInt(b >>> 0)) >> 32n
                    ));
                    break;
                }
                case 3:{
                    r = Number(BigInt.asIntN(
                        32,
                        (BigInt(a >>> 0) * BigInt(b >>> 0)) >> 32n
                    ));
                    break;
                }
                case 4:{
                    r = b === 0 ? -1 :
                        (a === -2147483648 && b === -1 ?
                        a : Math.trunc(a / b));
                    break;
                }
                case 5:{
                    r = b === 0 ? -1 :
                        Math.floor((a >>> 0) / (b >>> 0));
                    break;
                }
                case 6:{
                    r = b === 0 ? a :
                        (a === -2147483648 && b === -1 ?
                        0 : a % b);
                    break;
                }
                case 7:{
                    r = b === 0 ? a >>> 0 :
                        (a >>> 0) % (b >>> 0);
                    break;
                }
            }

        } else {

            switch (funct3) {

                case 0:{
                    if (funct7 === 0) r = a + b;
                    else if (funct7 === 0x20) r = a - b;
                    else throw new Error("Invalid ADD/SUB");
                    break;
                }
                case 1:{ r = a << (b & 31); break;}
                case 2:{ r = a < b ? 1 : 0; break;}
                case 3:{ r = (a >>> 0) < (b >>> 0) ? 1 : 0; break;}
                case 4:{ r = a ^ b; break; }

                case 5:
                    if (funct7 === 0) r = a >>> (b & 31);
                    else if (funct7 === 0x20) r = a >> (b & 31);
                    else throw new Error("Invalid SRL/SRA");
                    break;

                case 6: r = a | b; break;
                case 7: r = a & b; break;
            }
        }

        reg[rd] = r | 0;
    }

    // =====================================================
    // LOAD
    // =====================================================

    const opLOAD = () => {

        const addr = (reg[rs1] + imm) >>> 0;

        let value;

        switch (funct3) {

            // LB - Load Byte (signed)
            case 0b000: {
                value = memory_ctrl_ins.read8(addr) << 24 >> 24;
                break;
            }

            // LH - Load Halfword (signed)
            case 0b001: {
                value = memory_ctrl_ins.read16(addr) << 16 >> 16;
                break;
            }

            // LW - Load Word
            case 0b010: {
                value = memory_ctrl_ins.read32(addr) | 0;
                break;
            }

            // LBU - Load Byte (unsigned)
            case 0b100: {
                value = memory_ctrl_ins.read8(addr);
                break;
            }

            // LHU - Load Halfword (unsigned)
            case 0b101: {
                value = memory_ctrl_ins.read16(addr);
                break;
            }

            default: {
                throw new Error("Invalid LOAD");
                break;
            }
        }

        reg[rd] = value | 0;
    };

    // =====================================================
    // STORE
    // =====================================================

    const opSTORE = () => {

        const imm =
            ((instruction >>> 25) << 5) |
            ((instruction >>> 7) & 31);

        const offset = (imm << 20) >> 20;
        const addr = (reg[rs1] + offset) >>> 0;
        const value = reg[rs2];

        switch (funct3) {

            // SB - Store Byte
            case 0b000: {
                memory_ctrl_ins.write8(addr, value);
                break;
            }

            // SH - Store Halfword
            case 0b001: {
                memory_ctrl_ins.write16(addr, value);
                break;
            }

            // SW - Store Word
            case 0b010: {
                memory_ctrl_ins.write32(addr, value);
                break;
            }

            default: {
                throw new Error("Invalid STORE");
                break;
            }
        }
    };

    // =====================================================
    // BRANCH
    // =====================================================

    const opBRANCH =() => {

        const a = reg[rs1];
        const b = reg[rs2];

        const imm = (
            ((instruction >>> 31) << 12) |
            (((instruction >>> 7) & 1) << 11) |
            (((instruction >>> 25) & 63) << 5) |
            (((instruction >>> 8) & 15) << 1)
        );

        const offset = (imm << 19) >> 19;

        let take = false;

        switch (funct3) {

            case 0:{ take = a === b; break;}
            case 1:{ take = a !== b; break;}
            case 4:{ take = a < b; break;}
            case 5:{ take = a >= b; break;}
            case 6:{ take = (a >>> 0) < (b >>> 0); break;}
            case 7:{ take = (a >>> 0) >= (b >>> 0); break;}

            default:{
                throw new Error("Invalid BRANCH");
                break
            }
        }

        if (take)
            return  ((pc + offset) >>> 0);
        return (pc+4)>>>0
    }   

    // =====================================================
    // JUMPS
    // =====================================================

    const opJAL = () => {

        const imm = (
            ((instruction >>> 31) << 20) |
            (((instruction >>> 12) & 255) << 12) |
            (((instruction >>> 20) & 1) << 11) |
            (((instruction >>> 21) & 1023) << 1)
        );

        const offset = (imm << 11) >> 11;

        reg[rd] = (pc + 4) | 0;
        return  (pc + offset) >>> 0;
    }

    const opJALR = () =>{

        if (funct3 !== 0)
            throw new Error("Invalid JALR");

        const target = (reg[rs1] + imm) & ~1;

        reg[rd] = (pc + 4) | 0;
        return target >>> 0;
    }
    const opPPU = async ()=>{
        switch (funct7) {
            case 0b0000000:{
                switch (funct3) {
                    case 0b000:{  
                        let cmd_to_put_in_ppu_fifo = (BigInt(reg[rs1]>>>0) << 32n) | BigInt(reg[rs2]>>>0);
                        send_cmd_to_ppu(cmd_to_put_in_ppu_fifo);
                        break;
                    }
                        
                }
                break;
            }
            case 0b0000001:{
                switch(funct3){
                    case 0b000: {
                        let addr_to_frame_buffer= reg[rs1]>>>0;
                        let fb_horizontal_offset= reg[rs2]>>>0;
                        await set_addr_to_frame_buffer(addr_to_frame_buffer,fb_horizontal_offset);
                        break;
                    }
                }
            }
        }
    };

    // =====================================================
    // INSTRUCTION DECODE
    // =====================================================

    const decode= () => {

        const ins = instruction >>> 0;

        opcode = ins & 0x7f;

        rd = (ins >>> 7) & 0x1f;
        funct3 = (ins >>> 12) & 0x07;

        rs1 = (ins >>> 15) & 0x1f;
        rs2 = (ins >>> 20) & 0x1f;

        funct7 = (ins >>> 25) & 0x7f;

        // Immediate I
        imm = ins >> 20;
    }

    // =====================================================
    // EXECUTE
    // =====================================================

    const execute=  () => {

        let ret=null;
        switch (instruction & 0x7f) {

            // LOAD
            case 0x03: {opLOAD(); break;}

            // STORE
            case 0x23: { opSTORE(); break;}

            // OP-IMM
            case 0x13: {opIMM(); break;}

            // OP
            case 0x33: {opALU(); break;}

            // BRANCH
            case 0x63: {pc=(opBRANCH()-4)>>>0; break;}

            // LUI
            case 0x37: {reg[rd] = instruction & 0xfffff000; break; }

            // AUIPC
            case 0x17: { reg[rd] = (pc + (instruction & 0xfffff000)) | 0; break; }

            // JAL
            case 0x6f: {pc=(opJAL()-4)>>>0; break;}

            // JALR
            case 0x67: { pc=(opJALR()-4)>>>0; break;}


            // PPU instructions
            case 0x2b: { ret= opPPU();  break;}

            default: { throw new Error( "Illegal opcode: 0x" +(instruction & 0x7f).toString(16)); break;}
        }

        reg[0] = 0;
        return ret;
    }
    let step_cpu= ()=> {
            let ret=null;
            if(is_reset_cpu()){
                this.reset();
                return null;
            }
            switch (state) {

                // FETCH
                case 0: {
                    
                    instruction = memory_ctrl_ins.read32(pc);

                    if (instruction === undefined)
                        throw new Error("Instruction access fault");

                    state = 1;
                    break;
                }
                
                // DECODE
                case 1: {
                    decode();
                    state = 2;
                    break;
                }
                
                // EXECUTE
                case 2: {
                    ret=execute();
                    state = 3;
                    break;
                }
                
                // WRITEBACK / NEXT INSTRUCTION
                case 3: {
                    reg[0] = 0;
                    pc=(pc+4)>>>0;
                    state = halted ? 4 : 0;
                    break;
                }
                
                // HALT
                case 4:{ return false; break}


                default: { throw new Error("Invalid processor state"); break}
            }

            return ret;
    }
    return {
        reset() {
            reg.fill(0);
            pc = (0x80000000)>>>0;
            state = 0;
            running = false;
            halted = false;

            instruction = 0;

            opcode = 0;
            funct3 = 0;
            funct7 = 0;

            rs1 = 0;
            rs2 = 0;
            rd = 0;

            imm = 0;

        },

        // =====================================================
        // PROCESSOR PIPELINE / FSM
        // =====================================================

        

        async run(maxCycles = 1000000, keep_running) {
            const batchSize = 100000;
            for (let i = 0; (i < maxCycles)|| keep_running.is_ok ; i++) {
                let ret=step_cpu();
                if(ret!=null){
                    await ret;
                }

                if ((i + 1) % batchSize === 0) {
                    await new Promise(resolve => setTimeout(resolve, 0));
                }
            }
        }
    }


}
