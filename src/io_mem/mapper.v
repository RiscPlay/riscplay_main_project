module mapper(
    input  wire        clk,
    output wire [12:0] addr_main_memory,
    output wire [31:0] din_main_memory,
    input  wire [31:0] dout_main_memory,
    output wire        wre_main_memory,

    output wire [5:0]  addr_led_memory,
    output wire [31:0] din_led_memory,
    input  wire [31:0] dout_led_memory,
    output wire        wre_led_memory,

    output wire [5:0]  addr_control_cpu_memory,
    output wire [31:0] din_control_cpu_memory,
    input  wire [31:0] dout_control_cpu_memory,
    output wire        wre_control_cpu_memory,


    output wire [21:0]  addr_sdram_manager,
    output wire [31:0]  din_sdram_manager,
    input  wire [31:0]  dout_sdram_manager,
    output wire         wre_sdram_manager,


    input  wire [7:0]  out_from_sprite_buffer__cpu,
    output wire        sprite_buffer_wre__cpu,
    output wire [7:0]  input_to_sprite_buffer__cpu,
    output wire [13:0] addr_to_sprite_buffer__cpu,



    input wire [31:0] debug_signal,
    input wire [15:0] ps2_buttons,
    input wire [63:0] count_pulses_since_riscv_started,
    input wire [63:0] count_pulses_where_sdram_controller_is_idle,
    input wire [63:0] count_pulses_where_ppu_is_idle,



    input  wire [31:0] addr_mapper,
    input  wire [31:0] din_mapper,
    output wire [31:0] dout_mapper,
    input  wire        wre_mapper,

    input wire  [31:0] collision_in_group,

    input wire  [31:0] centisecond_tick_count,
    input wire  [15:0] gamepad_buttons_from_spi
    
);

reg sel_main;
reg sel_sdram;
reg sel_colision;
reg sel_sprite;
reg sel_control;
reg sel_centisecond_count;
reg sel_ps2_buttons;
reg sel_debug;
reg [31:0] addr_mapper__latch;
reg [31:0] din_mapper__latch;
reg        wre_mapper__latch;
//
// MAIN MEMORY
//
assign addr_main_memory = addr_mapper__latch[12:0];
assign din_main_memory  = din_mapper__latch;
assign wre_main_memory  = sel_main ? wre_mapper__latch : 1'b0;

//
// CONTROL CPU MEMORY
//
assign addr_control_cpu_memory = addr_mapper__latch[5:0];
assign din_control_cpu_memory  = din_mapper__latch;
assign wre_control_cpu_memory  = sel_control ? wre_mapper__latch : 1'b0;




//
// SDRAM MEMORY
//
assign addr_sdram_manager = addr_mapper__latch[21:0];
assign din_sdram_manager  = din_mapper__latch;
assign wre_sdram_manager  = sel_sdram ? wre_mapper__latch : 1'b0;






//assign addr_to_sprite_buffer__cpu = addr_mapper__latch[13:0];
//assign input_to_sprite_buffer__cpu  = din_mapper__latch[31:24] ;
//assign sprite_buffer_wre__cpu   = sel_sprite ? wre_mapper__latch : 1'b0;




//
// MUX de leitura
//

assign dout_mapper =
    sel_main                   ?    dout_main_memory :
    sel_colision               ?    collision_in_group :
    sel_sdram                  ?    dout_sdram_manager :
    sel_ps2_buttons            ?    buttons___ps2_and_gamepad_from_spi:              
                                    centisecond_tick_count;

reg [31:0] data_out_buffer;
reg ps2_buttons____32bits;
wire sel_main___wire                = addr_mapper[31:29]==3'b001;
wire sel_sdram___wire               = addr_mapper[31:28]==4'b1;
wire sel_colision___wire            = addr_mapper[31:26]==6'b1;
//wire sel_sprite___wire              = addr_mapper[31:25]==7'b1;
wire sel_control___wire             = addr_mapper[31:25]==7'b0 && addr_mapper[8]==1'b1;
//wire sel_debug___wire               = addr_mapper[31:25]==7'b0 && addr_mapper[8]==1'b0 && addr_mapper[3:0]==4'b1011;
wire sel_ps2_buttons___wire         = addr_mapper[31:25]==7'b0 && addr_mapper[8]==1'b0 && addr_mapper[3:0]==4'b0011;
wire sel_centisecond_count___wire   = addr_mapper[31:25]==7'b0 && addr_mapper[8]==1'b0 && addr_mapper[3:0]==4'b0000;
reg [31:0] buttons___ps2_and_gamepad_from_spi;
always @(posedge clk) begin
    sel_main<= sel_main___wire;
    sel_sdram<=sel_sdram___wire;
    sel_colision<=sel_colision___wire;
    //sel_sprite<=sel_sprite___wire; 
    sel_control<=sel_control___wire;
    sel_centisecond_count<= sel_centisecond_count___wire;
    sel_ps2_buttons<= sel_ps2_buttons___wire;
    //sel_debug<= sel_debug___wire;
    //buttons___ps2_and_gamepad_from_spi<={16'b0,gamepad_buttons_from_spi};
    buttons___ps2_and_gamepad_from_spi<={16'b0,ps2_buttons};
    addr_mapper__latch<=addr_mapper;
    din_mapper__latch<=din_mapper;
    wre_mapper__latch<=wre_mapper;
    data_out_buffer<=debug_signal;

end

endmodule