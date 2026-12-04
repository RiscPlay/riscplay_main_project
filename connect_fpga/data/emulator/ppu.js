function ppu(sdram){
    const sprite_buffer = new Uint8Array(16384); // 4096 bytes, inicializados com zero
    const pallet= new Uint32Array(256);
    const collision_in_group= new Uint8Array(32)
    const  bitsToUint32= (bits)=> {
        let value = 0;

        for (let i = 0; i < 32; i++) {
            value |= (bits[i] & 1) << i;
        }

        return value >>> 0;
    };

    const getBits = (value, high, low) =>{
        const width = BigInt(high - low + 1);
        const mask = (1n << width) - 1n;

        return Number((value >> BigInt(low)) & mask);
    };

    const getSignedBits=(value, high, low)=> {
        const width = high - low + 1;
        const bits = getBits(value, high, low);

        return Number(BigInt.asIntN(width, BigInt(bits)));
    };

    const extract_arguments_from_cmd = (cmd_to_process) =>{

        // Garante um inteiro sem sinal de 64 bits
        cmd_to_process = BigInt.asUintN(64, BigInt(cmd_to_process));

        const cmd_type                    = getBits(cmd_to_process, 63, 60);
        const addr_sdram_to_start         = getBits(cmd_to_process, 59, 39);
        const sprit_id                    = getBits(cmd_to_process, 38, 35);
        const color_argb_to_paint         = getBits(cmd_to_process, 31, 0);

        const start_addr_of_sprite_buffer = getBits(cmd_to_process, 31, 18);
        const length_sprite_buffer        = getBits(cmd_to_process, 17, 2);

        const current_sprite_width        = getBits(cmd_to_process, 34, 28);
        const current_sprite_height       = getBits(cmd_to_process, 27, 21);

        const inittial__posix_in_screen   = getSignedBits(cmd_to_process, 20, 11);
        const inittial__posiy_in_screen   = getSignedBits(cmd_to_process, 10, 2);
        const inv_x_during_render=getBits(cmd_to_process,1,1)==1; 
        const inv_y_during_render=getBits(cmd_to_process,0,0)==1;
        return {
            cmd_type,
            addr_sdram_to_start,
            sprit_id,
            color_argb_to_paint,
            start_addr_of_sprite_buffer,
            length_sprite_buffer,
            current_sprite_width,
            current_sprite_height,
            inittial__posix_in_screen,
            inittial__posiy_in_screen,
            inv_x_during_render,
            inv_y_during_render
        };
    };

    const detect_collision=(sprite_info_in_sdram,sprite_id,sprite_pixel_8bits)=>{
        let pixel_in_sdram_belong_to_other_sprite= (sprite_info_in_sdram)!=0xff;
        if(pixel_in_sdram_belong_to_other_sprite){
            let prev_sprite_id=(sprite_info_in_sdram)&0x3;
            let sprite_pixel_in_sdram_is_transparent=(sprite_info_in_sdram>>4)&0x1;
            let coll_bit1_pos_rendering=(sprite_id<<2)|prev_sprite_id;
            let coll_bit2_pos_rendering=coll_bit1_pos_rendering+ 16;
            let coll_bit1_pos_rendered=(prev_sprite_id<<2)|sprite_id;
            let coll_bit2_pos_rendered=coll_bit1_pos_rendered+16;


            if(sprite_pixel_8bits==0xff)
                var collision_in_transp_sprite_rendering=true;
            else 
                var collision_in_transp_sprite_rendering=false;
            if(sprite_pixel_in_sdram_is_transparent)
                collision_in_transp_sprite_rendered=true;
            else 
                collision_in_transp_sprite_rendered=false;
            
            if(collision_in_transp_sprite_rendering==false) 
                collision_in_group[coll_bit1_pos_rendering]=1;
            else 
                collision_in_group[coll_bit2_pos_rendering]=1;


            if(collision_in_transp_sprite_rendered==false) 
                collision_in_group[coll_bit1_pos_rendered]=1;
            else                   
                collision_in_group[coll_bit2_pos_rendered]=1;
        }
    };
    const clean_fb=(addr,color)=>{
        for(let i=0;i<180;i++){
            let row_index=i*320;
            for( let j=0;j<320;j++){
                sdram[addr+(row_index+j)]=color;
            }
        }
    };
    const load_sprite_in_buffer=(start_addr_sdram,start_addr_of_sprite_buffer,n_bytes_to_store)=>{
        let n_bytes_stored=0;
        while(true){
            let uint32v=sdram[start_addr_sdram];
            start_addr_sdram=start_addr_sdram+1;
            for(let k=0;k<4;k++){
                let b=((uint32v>>>((3-k)*8)) &0xff);
                sprite_buffer[start_addr_of_sprite_buffer+n_bytes_stored]=b;
                n_bytes_stored=n_bytes_stored+1;
                if(n_bytes_stored==n_bytes_to_store)
                    break;
            }
            if(n_bytes_stored==n_bytes_to_store)
                break;
        }
    };
    const load_pallet=(start_addr_sdram)=>{
        for(let k=0;k<256;k++){
            pallet[k]=sdram[start_addr_sdram];
            start_addr_sdram=start_addr_sdram+1;
        }
    };
    const render_sprite=(posix_in_screen__inittial,posiy_in_screen__inittial,inv_y_during_render,inv_x_during_render,addr_sdram_to_start,current_sprite_width,current_sprite_height, sprite_id)=>{
        let n_pixels_stored_in_sdram=0;
        let n_pixels_written_to_frame_buffer_line=0;
        let addr_sdram=addr_sdram_to_start;
        let posiy_in_screen=posiy_in_screen__inittial;

        for(let i=0;i<current_sprite_height;i++){
            if(inv_y_during_render==false)
                var row_index_in_sprite_buffer=i*current_sprite_width;
            else
                var row_index_in_sprite_buffer=(current_sprite_height*current_sprite_width) -(current_sprite_width*(i+1));
            let posix_in_screen=posix_in_screen__inittial;
            for(let j=0;j<current_sprite_width;j++){
                if(posiy_in_screen>=0 && posiy_in_screen<180 && posix_in_screen>=0 &&posix_in_screen<320){
                    
                    if(inv_x_during_render)
                        var index_to_get_pixel_from_sprite=row_index_in_sprite_buffer+(current_sprite_width-j-1);  
                    else 
                        var index_to_get_pixel_from_sprite=row_index_in_sprite_buffer+j;  
                    let sprite_pixel_8bits=sprite_buffer[index_to_get_pixel_from_sprite];
                    let sprite_pixel_32bits=pallet[sprite_pixel_8bits];
                    let sdram_pixel=sdram[addr_sdram+j]>>>0;
                    let sprite_info_in_sdram=sdram_pixel>>>24;
                    detect_collision(sprite_info_in_sdram,sprite_id,sprite_pixel_8bits);
                    if(sprite_pixel_8bits==0xff){
                        sdram[addr_sdram+j]=((9<<28)>>>0)|((sprite_id<<24)>>>0)|((sdram_pixel&0xffffff)>>>0);  
                    }
                    else{
                        sdram[addr_sdram+j]=((8<<28)>>>0)|((sprite_id<<24)>>>0)|((sprite_pixel_32bits&0xffffff)>>>0);  
                    }
                }
                posix_in_screen=posix_in_screen+1;
            }
            addr_sdram=addr_sdram+320;
            posiy_in_screen=posiy_in_screen+1
        }    
    };
    return{
        send_cmd(cmd){
            let args=extract_arguments_from_cmd(cmd);
            if(args.cmd_type==0x0){
                load_sprite_in_buffer(args.addr_sdram_to_start,args.start_addr_of_sprite_buffer,args.length_sprite_buffer);
            }
            else if(args.cmd_type==0x1){
                load_pallet(args.addr_sdram_to_start);
            }
            else if(args.cmd_type==0x2){
                render_sprite(args.inittial__posix_in_screen,args.inittial__posiy_in_screen,args.inv_y_during_render,args.inv_x_during_render,args.addr_sdram_to_start,args.current_sprite_width,args.current_sprite_height,args.sprit_id);
            }
            else if(args.cmd_type==0x3){
                clean_fb(args.addr_sdram_to_start,args.color_argb_to_paint);
            }
            else if(args.cmd_type==0x4){
                for(let i=0;i<32;i++)
                    collision_in_group[i]=0;
            }
        },
        get__sprite_pixel(addr){
            return sprite_buffer[addr];
        },
        set__sprite_pixel(addr,v){
            sprite_buffer[addr]=v;
        },
        get__collsion_group(addr){
            return bitsToUint32(collision_in_group);
        }
    }
}
