module PPU(
    input   wire        clk,
    input   wire        rst_n,
    output  reg  [21:0] addr_sdram_manager__pixel_ppu,
    output  reg  [31:0] din_sdram_manager__pixel_ppu,
    input   wire [31:0] dout_sdram_manager__pixel_ppu,
    output  reg         wre_sdram_manager__pixel_ppu,
    input   wire        sdram_manager_is_processing_request_from__pixel_ppu,
    input   wire [6:0]  n_32bits_words_processed_by_current_pixel_ppu_request,
    input   wire [63:0] cmd_to_insert_in_fifo,
    input   wire        wr_cmd,
    output  wire        fifo_cmd_empty,
    output  wire        processing_insert,
    output  wire [7:0]  out_from_sprite_buffer__cpu,
    input   wire        sprite_buffer_wre__cpu,
    input   wire [7:0]  input_to_sprite_buffer__cpu,
    input   wire [13:0] addr_to_sprite_buffer__cpu,
    input   wire        hdmi_ctrl_is_standby,
    output  reg  [31:0] debug_signal,
    output  reg  [63:0] count_pulses_where_ppu_is_idle,
    output  reg  [31:0] collision_in_group,
    input   wire        cpu_reseted,
    input   wire        cpu_enabled

);
`define  __LOW_RESOLUTION__
`ifndef __LOW_RESOLUTION__
    `define __N_PIXELS_IN_FRAME_BUFFER 20'd230400
`else
    `define __N_PIXELS_IN_FRAME_BUFFER 20'd57600
`endif
`define ___COLISSION___

wire [63:0] cmd_to_process;
reg pop_signal;
wire processing_pop;
fifo_cmd_ppu fifo_cmd_ppu__01(
    .clk(clk),
    .rst_n(rst_n),
    .wr_data(cmd_to_insert_in_fifo),
    .wr_en(wr_cmd),
    .rd_data(cmd_to_process),
    .rd_en(pop_signal),
    .empty(fifo_cmd_empty),
    .processing_insert(processing_insert),
    .processing_pop(processing_pop)
);


integer i2;

wire  [7:0] out_from_sprite_buffer;
reg        sprite_buffer_wre;
reg  [7:0]  input_to_sprite_buffer;
reg  [13:0] addr_to_sprite_buffer;

wire [31:0] word_to_write_in___sprite_buffer__ins=dout_sdram_manager__pixel_ppu;
reg  [3:0] mask__to_write_____word_to_write_in___sprite_buffer__ins;
reg        wre_to_write_____word_to_write_in___sprite_buffer__ins;
`ifndef            __RTL_SIMULATION__
    sprite_buffer sprite_buffer__ins(
            .clk(clk), //input clka
            .addr_a(addr_to_sprite_buffer), //input [13:0] ada
            .din_a(input_to_sprite_buffer), //input [7:0] dina
            .dout_a(out_from_sprite_buffer), //output [7:0] douta
            .wre_a(sprite_buffer_wre), //input wrea
            .addr_b(addr_to_sprite_buffer__cpu), //input [13:0] adb
            .din_b(input_to_sprite_buffer__cpu), //input [7:0] dinb
            .wre_b(sprite_buffer_wre__cpu), //input wreb
            .dout_b(out_from_sprite_buffer__cpu),
            .din_32(word_to_write_in___sprite_buffer__ins),
            .addr_32(addr_to_sprite_buffer[13:2]),
            .mask_32(mask__to_write_____word_to_write_in___sprite_buffer__ins),
            .wre_32(wre_to_write_____word_to_write_in___sprite_buffer__ins)
    );
`else
    Simulation_DPB__Sprite_BUFFER Simulation_DPB__Sprite_BUFFER___ins(
            .clka(clk), //input clka
            .ada(addr_to_sprite_buffer), //input [13:0] ada
            .dina(input_to_sprite_buffer), //input [7:0] dina
            .douta(out_from_sprite_buffer), //output [7:0] douta
            .wrea(sprite_buffer_wre), //input wrea
            .clkb(clk), //input clkb
            .adb(addr_to_sprite_buffer__cpu), //input [13:0] adb
            .dinb(input_to_sprite_buffer__cpu), //input [7:0] dinb
            .wreb(sprite_buffer_wre__cpu), //input wreb
            .doutb(out_from_sprite_buffer__cpu),
            .ocea(1'b1), //input ocea
            .cea(1'b1), //input cea
            .reseta(1'b0), //input reseta
            .oceb(1'b1), //input oceb
            .ceb(1'b1), //input ceb
            .resetb(1'b0) //input resetb
    );
`endif

wire [3:0]  cmd_type=cmd_to_process[63:60];
wire [20:0] addr_sdram_to_start=cmd_to_process[59:39];
wire [3:0]  sprit_id=cmd_to_process[38:35];
wire [31:0] color_argb_to_paint=cmd_to_process[31:0];
wire [13:0] start_addr_of_sprite_buffer=cmd_to_process[31:18];
wire [15:0] length_sprite_buffer=cmd_to_process[17:2];
wire [6:0] current_sprite_width=cmd_to_process[34:28];
wire [6:0] current_sprite_height=cmd_to_process[27:21];
wire signed [9:0] inittial__posix_in_screen= cmd_to_process[20:11];
wire signed [8:0] inittial__posiy_in_screen= cmd_to_process[10:2];

wire inv_x_during_render=cmd_to_process[1]; 
wire inv_y_during_render=cmd_to_process[0]; 

reg  [31:0] pallet [0:255];
reg signed [9:0] posix_in_screen;
reg signed [8:0] posiy_in_screen;
localparam signed [9:0] size_x_screen = 10'sd320;
localparam signed [8:0] size_y_screen = 9'sd180;



localparam cmd_type__load_pallet  = 4'h0;




localparam STATE_IDLE_P0  = 8'h00;
localparam STATE_IDLE_P1  = 8'h40;

localparam STATE_SDRAM_TO_PALLET_P0  = 8'h01;
localparam STATE_SDRAM_TO_PALLET_P1  = 8'h02;
localparam STATE_SDRAM_TO_PALLET_P2  = 8'h03;
localparam STATE_SDRAM_TO_PALLET_P3  = 8'h04;
localparam STATE_SDRAM_TO_BUFFER_P0  = 8'h05;
localparam STATE_SDRAM_TO_BUFFER_P1  = 8'h06;
localparam STATE_SDRAM_TO_BUFFER_P2  = 8'h07;
localparam STATE_SDRAM_TO_BUFFER_P3  = 8'h08;
localparam STATE_SDRAM_TO_BUFFER_P4  = 8'h09;

localparam STATE_RENDER_SPRITE_TO_SDRAM_P0  = 8'h0a;
localparam STATE_RENDER_SPRITE_TO_SDRAM_P1  = 8'h0b;
localparam STATE_RENDER_SPRITE_TO_SDRAM_P2  = 8'h0c;
localparam STATE_RENDER_SPRITE_TO_SDRAM_P3  = 8'h0d;
localparam STATE_RENDER_SPRITE_TO_SDRAM_P4  = 8'h0e;
localparam STATE_RENDER_SPRITE_TO_SDRAM_P5  = 8'h0f;

localparam STATE_CLEAN_FB_P0  = 8'h10;
localparam STATE_CLEAN_FB_P1  = 8'h11;
localparam STATE_CLEAN_FB_P2  = 8'h12;
localparam STATE_CLEAN_FB_P3  = 8'h13;
localparam STATE_CLEAN_FB_P4  = 8'h14;
localparam STATE_CLEAN_FB_P5  = 8'h15;

localparam STATE_CLEAN_COLISION_STACK  = 8'h16;


localparam STATE_INVALID  = 8'hff;

wire sync__state=state==state_prev;
reg [7:0] state;
reg [7:0] state_prev;
reg [7:0] time_that_stage_hold;
always @(posedge clk) begin
    if(rst_n==1'b1) begin
        if(sync__state) begin
            if(time_that_stage_hold<8'hff) begin
                time_that_stage_hold<=time_that_stage_hold+8'h01;
            end
        end
        else begin
            time_that_stage_hold<=8'h00;
        end
        state_prev<=state;
    end
    else begin 
        time_that_stage_hold<=8'h00;
        state_prev<=STATE_INVALID;
    end
end

always @(posedge clk) begin

    if(cpu_reseted) begin
        count_pulses_where_ppu_is_idle<=64'h0;
    end
    else if(fifo_cmd_empty) begin
        if(cpu_enabled)
            count_pulses_where_ppu_is_idle<=count_pulses_where_ppu_is_idle+64'h1;
    end
end

localparam CMD_TYPE__DATA_FROM_SDRAM_TO_BUFFER  = 4'h0;
localparam CMD_TYPE__DATA_FROM_SDRAM_TO_PALLET  = 4'h1;
localparam CMD_TYPE__RENDER_SPRITE = 4'h2;
localparam CMD_TYPE__CLEAN_FRAME_BUFFER = 4'h3;
localparam CMD_TYPE__CLEAN_COLISION_STACK=4'h4;
localparam CMD_TYPE__NONE=4'h5;

reg [8:0]  pointer_to_write_in_pallet;
reg [6:0]  pointer_to_write_in_sdram;
reg [19:0] n_pixel_wrote_in_sdram;
reg [19:0] n_pixel_send_to_write_in_sdram;

reg [21:0] pointer_to_get_data_from_sdram;
reg [20:0] addr_sdram;
reg [20:0] addr_sdram_prev;
reg [20:0] addr_sdram_to_start_current_line;



reg [15:0] n_bytes_stored_in_sprite_buffer;
reg [15:0] n_bytes_stored_in_sprite_buffer_plus1;
reg [15:0] n_bytes_stored_in_sprite_buffer_plus2;
reg [15:0] n_bytes_stored_in_sprite_buffer_plus3;

reg [15:0] n_pixels_stored_in_sdram;
reg [1:0]  pointer_get_byte_from__dout_sdram;
reg collision_happened;
reg [7:0] n_pixels_written_to_frame_buffer_line;
reg [20:0] last_n_pixels_written_to_sdram;
reg [15:0] length_sprite_buffer__latch;



reg [4:0] coll_bit1_pos_rendering;
reg [4:0] coll_bit2_pos_rendering;

reg [4:0] coll_bit1_pos_rendered;
reg [4:0] coll_bit2_pos_rendered;

reg collision_in_transp_sprite_rendering;
reg collision_in_transp_sprite_rendered;
reg [6:0] render_read_burst_len;
reg [1:0] next_op_cmd_to_read_sdram;
reg defined_new_addr_to_read_in_sdram;
always @(posedge clk) begin
    if(!rst_n) begin
        `ifndef            __RTL_SIMULATION__
            for (i2 = 0; i2 < 256; i2 = i2 + 1) begin
                pallet[i2] <= 32'h0;
            end
        `endif 
        state<=STATE_INVALID;
        pointer_to_write_in_pallet<=8'h0;
        pointer_to_get_data_from_sdram<=22'h0;
        addr_sdram<=21'h0;
        n_bytes_stored_in_sprite_buffer<=16'h0000;
        addr_to_sprite_buffer<=14'h0;
        sprite_buffer_wre<=1'b0;
        collision_happened<=1'b0;
        length_sprite_buffer__latch<=16'h0;
        next_op_cmd_to_read_sdram<=2'b00;
        debug_signal<=32'hf;
        wre_to_write_____word_to_write_in___sprite_buffer__ins<=1'b0;
        mask__to_write_____word_to_write_in___sprite_buffer__ins<=4'b0000;
    end
    else begin
        case(state)
            default: state<=STATE_IDLE_P0;
            STATE_IDLE_P0: begin
                next_op_cmd_to_read_sdram<=2'b00;
                wre_sdram_manager__pixel_ppu<=1'b0;
                if(sync__state==1'b0) begin
                    pop_signal<=1'b1;
                end
                else begin
                    pop_signal<=1'b0;
                    state<=STATE_IDLE_P1;
                end

            end
            STATE_IDLE_P1: begin
                if(processing_pop==1'b0) begin
                    if(cmd_type== CMD_TYPE__DATA_FROM_SDRAM_TO_BUFFER  || cmd_type==CMD_TYPE__DATA_FROM_SDRAM_TO_PALLET) begin
                        din_sdram_manager__pixel_ppu <= {2'b00, addr_sdram_to_start, 7'b1000000, next_op_cmd_to_read_sdram};
                        addr_sdram_manager__pixel_ppu<= 22'b1000000000000000000000;
                        wre_sdram_manager__pixel_ppu<=1'b1;
                        next_op_cmd_to_read_sdram[1]<=!next_op_cmd_to_read_sdram[1];
                        defined_new_addr_to_read_in_sdram<=1'b0;
                    end
                    case (cmd_type)
                        CMD_TYPE__DATA_FROM_SDRAM_TO_BUFFER: begin
                            state<=STATE_SDRAM_TO_BUFFER_P0;
                            addr_sdram<=addr_sdram_to_start;
                            addr_to_sprite_buffer<=start_addr_of_sprite_buffer;
                            n_bytes_stored_in_sprite_buffer<=16'h0000;
                            n_bytes_stored_in_sprite_buffer_plus1<=16'h0001;
                            n_bytes_stored_in_sprite_buffer_plus2<=16'h0002;
                            n_bytes_stored_in_sprite_buffer_plus3<=16'h0003;
                            length_sprite_buffer__latch<=length_sprite_buffer;

                        end
                        CMD_TYPE__RENDER_SPRITE: begin
                            state<=STATE_RENDER_SPRITE_TO_SDRAM_P0;
                            addr_sdram<=addr_sdram_to_start;
                            posix_in_screen<=inittial__posix_in_screen;
                            posiy_in_screen<=inittial__posiy_in_screen;
                            if(inv_y_during_render) begin
                                addr_to_sprite_buffer<=((current_sprite_width*current_sprite_height)-current_sprite_width);
                            end
                            else if(inv_x_during_render) begin
                                addr_to_sprite_buffer<=(current_sprite_width)-16'h1;
                            end
                            else begin
                                addr_to_sprite_buffer<=14'h0;
                            end


                            addr_sdram_to_start_current_line<=addr_sdram_to_start;
                            n_pixels_stored_in_sdram<=16'h0000;
                            n_pixels_written_to_frame_buffer_line<=8'h00;
                            if(current_sprite_width>7'd64)
                                din_sdram_manager__pixel_ppu <= {2'b00, addr_sdram_to_start, 7'd64, next_op_cmd_to_read_sdram};
                            else 
                                din_sdram_manager__pixel_ppu <= {2'b00, addr_sdram_to_start, current_sprite_width, next_op_cmd_to_read_sdram};
                            
                            addr_sdram_manager__pixel_ppu<= 22'b1000000000000000000000;
                            wre_sdram_manager__pixel_ppu<=1'b1;
                            pointer_to_get_data_from_sdram<=22'h0;
                            defined_new_addr_to_read_in_sdram<=1'b0;
                        end
                        CMD_TYPE__DATA_FROM_SDRAM_TO_PALLET: begin
                            state<=STATE_SDRAM_TO_PALLET_P0;
                            pointer_to_write_in_pallet<=9'h0;
                            addr_sdram<=addr_sdram_to_start;


                        end
                        CMD_TYPE__CLEAN_FRAME_BUFFER: begin
                            state<=STATE_CLEAN_FB_P0;
                            addr_sdram<=addr_sdram_to_start;
                            addr_sdram_prev<=addr_sdram_to_start;
                            addr_sdram_manager__pixel_ppu<=22'h0;
                            pointer_to_write_in_sdram<=7'b0000000;
                            n_pixel_wrote_in_sdram<=20'h000;
                        end
                        CMD_TYPE__CLEAN_COLISION_STACK: begin
                            state<=STATE_CLEAN_COLISION_STACK;
                        end
                        CMD_TYPE__NONE: begin
                            state<=STATE_IDLE_P0;
                        end
                    endcase
                end
            end
            STATE_CLEAN_COLISION_STACK: begin
                state<=STATE_IDLE_P0;
                collision_in_group<=32'h0;
            end
            STATE_CLEAN_FB_P0: begin
                addr_sdram_manager__pixel_ppu[21:13]<=9'b100000001;
                addr_sdram_manager__pixel_ppu[5:0]<=pointer_to_write_in_sdram[5:0];
                n_pixel_send_to_write_in_sdram<=n_pixel_send_to_write_in_sdram+20'h1;
                din_sdram_manager__pixel_ppu<=color_argb_to_paint; 
                wre_sdram_manager__pixel_ppu<=1'b1;
                pointer_to_write_in_sdram<=pointer_to_write_in_sdram+7'b0000001;
                state<=STATE_CLEAN_FB_P1;
            end
            STATE_CLEAN_FB_P1: begin 
                if(sync__state==1'b1 && time_that_stage_hold==8'h00) begin
                    wre_sdram_manager__pixel_ppu<=1'b0;
                    if( pointer_to_write_in_sdram==7'b1000000) begin
                        state<=STATE_CLEAN_FB_P2;
                    end
                    else begin
                        state<=STATE_CLEAN_FB_P0;
                    end
                end
            end
            STATE_CLEAN_FB_P2: begin       
                addr_sdram_manager__pixel_ppu<= 22'b1000000000000000000000;
                din_sdram_manager__pixel_ppu <= {2'b00, addr_sdram, pointer_to_write_in_sdram, 2'b01};
                wre_sdram_manager__pixel_ppu<=1'b1;
                n_pixel_wrote_in_sdram<=n_pixel_wrote_in_sdram+20'd64;
                state<=STATE_CLEAN_FB_P3;
            end
            STATE_CLEAN_FB_P3: begin

                if(sync__state && time_that_stage_hold>8'h04) begin
                    wre_sdram_manager__pixel_ppu<=1'b0;
                    if( sdram_manager_is_processing_request_from__pixel_ppu==1'b0) begin
                        if(n_pixel_wrote_in_sdram!=`__N_PIXELS_IN_FRAME_BUFFER) begin
                            addr_sdram<=addr_sdram+20'd64;
                            state<=STATE_CLEAN_FB_P2;
                        end
                        else begin
                            state<=STATE_IDLE_P0;
                        end
                    end
                end
            end
            STATE_SDRAM_TO_BUFFER_P0: begin
                if(sync__state==1'b0 && state_prev==STATE_IDLE_P1) begin
                    defined_new_addr_to_read_in_sdram<=1'b1;
                end
                if(sync__state==1'b1 && defined_new_addr_to_read_in_sdram && sdram_manager_is_processing_request_from__pixel_ppu) begin
                    wre_sdram_manager__pixel_ppu<=1'b0;
                end
                if(wre_sdram_manager__pixel_ppu==1'b0 && sdram_manager_is_processing_request_from__pixel_ppu==1'b0) begin
                    if((n_bytes_stored_in_sprite_buffer+16'h0100)<length_sprite_buffer__latch) begin
                        din_sdram_manager__pixel_ppu <= {2'b00, addr_sdram+21'd64, 7'b1000000, next_op_cmd_to_read_sdram};
                        addr_sdram_manager__pixel_ppu<= 22'b1000000000000000000000;
                        wre_sdram_manager__pixel_ppu<=1'b1;
                    end
                    state<=STATE_SDRAM_TO_BUFFER_P2;
                    defined_new_addr_to_read_in_sdram<=1'b0;
                
                    pointer_to_get_data_from_sdram<=22'h0;
                end
            end
            STATE_SDRAM_TO_BUFFER_P2: begin
                if(sdram_manager_is_processing_request_from__pixel_ppu) 
                    wre_sdram_manager__pixel_ppu<=1'b0;
                addr_sdram_manager__pixel_ppu[21]<=1'b0;
                addr_sdram_manager__pixel_ppu[6:0]<=pointer_to_get_data_from_sdram[6:0];
                addr_sdram_manager__pixel_ppu[7]<=!next_op_cmd_to_read_sdram[1];
                pointer_to_get_data_from_sdram<=pointer_to_get_data_from_sdram+22'h1;
                if(pointer_to_get_data_from_sdram[6:0]==7'b1000000) begin
                    state<=STATE_SDRAM_TO_BUFFER_P0;
                    next_op_cmd_to_read_sdram[1]<=!next_op_cmd_to_read_sdram[1]; 
                    addr_sdram<=addr_sdram+21'd64;
                end
                else begin 
                    state<=STATE_SDRAM_TO_BUFFER_P3;
                    mask__to_write_____word_to_write_in___sprite_buffer__ins<=4'b0000;
                end
            end
            STATE_SDRAM_TO_BUFFER_P3: begin
                if(sdram_manager_is_processing_request_from__pixel_ppu) 
                    wre_sdram_manager__pixel_ppu<=1'b0; 
                
                mask__to_write_____word_to_write_in___sprite_buffer__ins[0]<=1'b1;
                if(n_bytes_stored_in_sprite_buffer_plus1<length_sprite_buffer__latch)
                    mask__to_write_____word_to_write_in___sprite_buffer__ins[1]<=1'b1;
                if(n_bytes_stored_in_sprite_buffer_plus2<length_sprite_buffer__latch)
                    mask__to_write_____word_to_write_in___sprite_buffer__ins[2]<=1'b1;
                if(n_bytes_stored_in_sprite_buffer_plus3<length_sprite_buffer__latch)
                    mask__to_write_____word_to_write_in___sprite_buffer__ins[3]<=1'b1;  
                if(sync__state && time_that_stage_hold==8'h02) begin    
                    wre_to_write_____word_to_write_in___sprite_buffer__ins<=1'b1;
                    state<=STATE_SDRAM_TO_BUFFER_P4;
                end
            
            end
            STATE_SDRAM_TO_BUFFER_P4: begin
                if(sdram_manager_is_processing_request_from__pixel_ppu) 
                    wre_sdram_manager__pixel_ppu<=1'b0;
                if(sync__state==1'b0) begin
                    n_bytes_stored_in_sprite_buffer<=n_bytes_stored_in_sprite_buffer+16'h4;
                    n_bytes_stored_in_sprite_buffer_plus1<=n_bytes_stored_in_sprite_buffer_plus1+16'h4;
                    n_bytes_stored_in_sprite_buffer_plus2<=n_bytes_stored_in_sprite_buffer_plus2+16'h4;
                    n_bytes_stored_in_sprite_buffer_plus3<=n_bytes_stored_in_sprite_buffer_plus3+16'h4;
                end
                if(sync__state && time_that_stage_hold==8'h01) begin    
                    sprite_buffer_wre<=1'b0;
                    wre_to_write_____word_to_write_in___sprite_buffer__ins<=1'b0; 
                    addr_to_sprite_buffer<=addr_to_sprite_buffer+14'h4;
                    mask__to_write_____word_to_write_in___sprite_buffer__ins<=4'b0000;
                    if(n_bytes_stored_in_sprite_buffer>=length_sprite_buffer__latch) begin
                        state<=STATE_IDLE_P0;
                    end
                    else begin
                        state<=STATE_SDRAM_TO_BUFFER_P2;
                    end
                end
            end
            STATE_RENDER_SPRITE_TO_SDRAM_P0: begin
                if(sync__state==1'b0 && state_prev!=STATE_IDLE_P1  && n_pixels_written_to_frame_buffer_line>={1'b0,current_sprite_width}) begin
                    posix_in_screen <= inittial__posix_in_screen;
                    posiy_in_screen <= posiy_in_screen + 9'sd1;
                end
                if(sync__state==1'b0) begin
                    next_op_cmd_to_read_sdram[1]<=!next_op_cmd_to_read_sdram[1];
                    defined_new_addr_to_read_in_sdram<=1'b0;
                    addr_sdram_prev<=addr_sdram;
                end
                if(sync__state==1'b1  && sdram_manager_is_processing_request_from__pixel_ppu==1'b1 && defined_new_addr_to_read_in_sdram==1'b0) begin
                    wre_sdram_manager__pixel_ppu<=1'b0;
                    if((n_pixels_written_to_frame_buffer_line+8'd64)>={1'b0,current_sprite_width}) begin
                        `ifndef __LOW_RESOLUTION__
                        addr_sdram<=addr_sdram_to_start_current_line+21'd640;
                        addr_sdram_to_start_current_line<=addr_sdram_to_start_current_line+21'd640;
                        `else 
                        addr_sdram<=addr_sdram_to_start_current_line+21'd320;
                        addr_sdram_to_start_current_line<=addr_sdram_to_start_current_line+21'd320;
                        `endif
                        if(current_sprite_width<7'd64) 
                            render_read_burst_len<=current_sprite_width;
                        else
                            render_read_burst_len<=7'd64;
                        n_pixels_written_to_frame_buffer_line<=8'h00;
                        debug_signal<=debug_signal+32'h1;

                    end
                    else begin
                        addr_sdram<=addr_sdram+21'd64;
                        render_read_burst_len<=7'd64-current_sprite_width;

                    end
                    defined_new_addr_to_read_in_sdram<=1'b1;
                end
                else if(sync__state==1'b1 && defined_new_addr_to_read_in_sdram==1'b1 && sdram_manager_is_processing_request_from__pixel_ppu==1'b0) begin
                    if(n_pixels_stored_in_sdram>=length_sprite_buffer__latch) begin                      
                            state <= STATE_IDLE_P0;
                    end
                    else begin
                        din_sdram_manager__pixel_ppu <= {2'b00, addr_sdram, render_read_burst_len, next_op_cmd_to_read_sdram};
                        addr_sdram_manager__pixel_ppu<= 22'b1000000000000000000000;
                        wre_sdram_manager__pixel_ppu<=1'b1;
                        state<=STATE_RENDER_SPRITE_TO_SDRAM_P2;
                        pointer_to_get_data_from_sdram<=22'h0;
                    end
                end
            end
            
            STATE_RENDER_SPRITE_TO_SDRAM_P2: begin
                if( sync__state  && ((wre_sdram_manager__pixel_ppu==1'b1 && sdram_manager_is_processing_request_from__pixel_ppu==1'b1) ||wre_sdram_manager__pixel_ppu==1'b0)) begin
                    wre_sdram_manager__pixel_ppu<=1'b0;
                    addr_sdram_manager__pixel_ppu[6:0]<=pointer_to_get_data_from_sdram[6:0];
                    pointer_to_get_data_from_sdram<=pointer_to_get_data_from_sdram+22'h1;
                    addr_sdram_manager__pixel_ppu[7]<=!next_op_cmd_to_read_sdram[1];
                    
                    state<=STATE_RENDER_SPRITE_TO_SDRAM_P3;
                    collision_happened<=1'b0;
                    addr_sdram_manager__pixel_ppu[21:13]<=9'b0;

                end
            end
            STATE_RENDER_SPRITE_TO_SDRAM_P3: begin
                if(sync__state) begin
                    n_pixels_written_to_frame_buffer_line<=n_pixels_written_to_frame_buffer_line+8'h01;
                    addr_sdram_manager__pixel_ppu[21:13]<=9'b100000001;
                    addr_sdram_manager__pixel_ppu[7]<=1'b0;
                    if(n_pixels_stored_in_sdram<length_sprite_buffer__latch && posix_in_screen>= 10'sd0 && posiy_in_screen>= 9'sd0 && posiy_in_screen<size_y_screen && posix_in_screen<size_x_screen)  begin
                        if(dout_sdram_manager__pixel_ppu[31:24]!=8'hff && dout_sdram_manager__pixel_ppu[27:24]!=sprit_id) begin
                            `ifdef ___COLISSION___ 
                                collision_happened<=1'b1;
                                coll_bit1_pos_rendering<={1'b0,sprit_id[1:0],dout_sdram_manager__pixel_ppu[25:24]};
                                coll_bit2_pos_rendering<={1'b0,sprit_id[1:0],dout_sdram_manager__pixel_ppu[25:24]}+5'b10000;

                                coll_bit1_pos_rendered<={1'b0,dout_sdram_manager__pixel_ppu[25:24],sprit_id[1:0]};
                                coll_bit2_pos_rendered<={1'b0,dout_sdram_manager__pixel_ppu[25:24],sprit_id[1:0]}+5'b10000;
                                if(out_from_sprite_buffer==8'hff)
                                    collision_in_transp_sprite_rendering<=1'b1;
                                else 
                                    collision_in_transp_sprite_rendering<=1'b0;
                                if(dout_sdram_manager__pixel_ppu[28])
                                    collision_in_transp_sprite_rendered<=1'b1;
                                else 
                                    collision_in_transp_sprite_rendered<=1'b0;
                            `endif
                        end
                        if(out_from_sprite_buffer==8'hff) begin
                            din_sdram_manager__pixel_ppu<={4'b1001,sprit_id,dout_sdram_manager__pixel_ppu[23:0]};
                        end
                        else begin
                            din_sdram_manager__pixel_ppu<={4'b1000,sprit_id,pallet[out_from_sprite_buffer][23:0]};
                        end
                    end
                    else begin
                        din_sdram_manager__pixel_ppu<=dout_sdram_manager__pixel_ppu;
                    end
                    wre_sdram_manager__pixel_ppu<=1'b1;
                    state<=STATE_RENDER_SPRITE_TO_SDRAM_P4;
                end
            end
            STATE_RENDER_SPRITE_TO_SDRAM_P4: begin
                    
            
                if(sync__state) begin 
                    if(
                        pointer_to_get_data_from_sdram[6:0]==7'b1000000 || (n_pixels_stored_in_sdram==length_sprite_buffer__latch) ||
                        (n_pixels_written_to_frame_buffer_line==current_sprite_width)
                    ) begin
                        if(sdram_manager_is_processing_request_from__pixel_ppu==1'b0) begin
                            din_sdram_manager__pixel_ppu <= {2'b00, addr_sdram_prev, pointer_to_get_data_from_sdram[6:0], 2'b01};
                            addr_sdram_manager__pixel_ppu<= 22'b1000000000000000000000;
                            wre_sdram_manager__pixel_ppu<=1'b1;
                            last_n_pixels_written_to_sdram[6:0]<=pointer_to_get_data_from_sdram[6:0];
                            state<=STATE_RENDER_SPRITE_TO_SDRAM_P0;
                        end
                    end
                    else begin 
                        state<=STATE_RENDER_SPRITE_TO_SDRAM_P2;
                    end    
                    if(collision_happened) begin
                        if(collision_in_transp_sprite_rendering==1'b0) 
                            collision_in_group[coll_bit1_pos_rendering]<=1'b1;
                        else 
                            collision_in_group[coll_bit2_pos_rendering]<=1'b1;


                        if(collision_in_transp_sprite_rendered==1'b0) 
                            collision_in_group[coll_bit1_pos_rendered]<=1'b1;
                        else                   
                            collision_in_group[coll_bit2_pos_rendered]<=1'b1;
                    end                
                end
                else begin
                    if(n_pixels_written_to_frame_buffer_line[6:0]<current_sprite_width || (inv_y_during_render==1'b0 && inv_x_during_render==1'b0)) begin
                        if(inv_x_during_render==1'b0) begin
                            addr_to_sprite_buffer<=addr_to_sprite_buffer+14'b1;
                        end
                        else begin
                            addr_to_sprite_buffer<=addr_to_sprite_buffer-14'b1;
                        end
                    end
                    else begin
                        if(inv_y_during_render) begin
                            addr_to_sprite_buffer<=addr_to_sprite_buffer-(current_sprite_width<<1)+16'h1;
                        end
                        else if(inv_x_during_render) begin
                            addr_to_sprite_buffer<=n_pixels_stored_in_sdram[13:0];
                        end
                        
                        
                    end
                    if(n_pixels_stored_in_sdram<length_sprite_buffer__latch) 
                        n_pixels_stored_in_sdram<=n_pixels_stored_in_sdram+16'h0001;
                    
                    posix_in_screen<=posix_in_screen+10'sd1;
                    wre_sdram_manager__pixel_ppu<=1'b0;


                end
            end
            STATE_SDRAM_TO_PALLET_P0: begin
                if(sync__state==1'b0 && state_prev==STATE_IDLE_P1) begin
                    defined_new_addr_to_read_in_sdram<=1'b1;
                end
                if(sync__state==1'b1 &&  defined_new_addr_to_read_in_sdram) begin
                    wre_sdram_manager__pixel_ppu<=1'b0;
                    defined_new_addr_to_read_in_sdram<=1'b0;
                end

                if(wre_sdram_manager__pixel_ppu==1'b0  && sdram_manager_is_processing_request_from__pixel_ppu==1'b0) begin
                    if((pointer_to_write_in_pallet+9'd64)< 9'd256) begin
                        din_sdram_manager__pixel_ppu <= {2'b00, addr_sdram+21'd64, 7'b1000000, next_op_cmd_to_read_sdram};
                        addr_sdram_manager__pixel_ppu<= 22'b1000000000000000000000;
                        wre_sdram_manager__pixel_ppu<=1'b1;
                    end
                    pointer_to_get_data_from_sdram<=22'h0;
                    state<=STATE_SDRAM_TO_PALLET_P2;

                end
                
            end
            STATE_SDRAM_TO_PALLET_P2: begin
                if(sdram_manager_is_processing_request_from__pixel_ppu) 
                    wre_sdram_manager__pixel_ppu<=1'b0;

                addr_sdram_manager__pixel_ppu[21]<=1'b0;
                addr_sdram_manager__pixel_ppu[6:0]<=pointer_to_get_data_from_sdram[6:0];
                addr_sdram_manager__pixel_ppu[7]<=!next_op_cmd_to_read_sdram[1];
                                
                pointer_to_get_data_from_sdram<=pointer_to_get_data_from_sdram+22'h1;
                state<=STATE_SDRAM_TO_PALLET_P3;
            end
            STATE_SDRAM_TO_PALLET_P3: begin
                if(sdram_manager_is_processing_request_from__pixel_ppu) 
                    wre_sdram_manager__pixel_ppu<=1'b0;
                if(sync__state) begin
                    addr_sdram<=addr_sdram+21'h1;
                    pallet[pointer_to_write_in_pallet[7:0]]<=dout_sdram_manager__pixel_ppu;
                    pointer_to_write_in_pallet<=pointer_to_write_in_pallet+9'd1;
                    if(pointer_to_write_in_pallet==9'd255) begin
                        state<=STATE_IDLE_P0;
                    end
                    else if(pointer_to_get_data_from_sdram[6:0]==7'b1000000 ) begin
                        state<=STATE_SDRAM_TO_PALLET_P0;
                        next_op_cmd_to_read_sdram[1]<=!next_op_cmd_to_read_sdram[1];
                    end
                    else begin
                        state<=STATE_SDRAM_TO_PALLET_P2;
                    end
                end
            end
        endcase
        
    end
end
endmodule