// 32 bits, all initially set to HIGH (1).
// 0 = pressed; 1 = released.

function ps2_ctrl(){
    const ps2_buttons = new Uint8Array(32).fill(1);

    const key_mapping = {
        KeyA: 15,       // Square
        KeyW: 12,       // Triangle
        KeyD: 13,       // Circle
        KeyX: 14,       // Cross

        KeyQ: 10,       // L1
        KeyC: 8,      // L2

        KeyE: 11,       // R1
        KeyZ: 9,      // R2

        ArrowUp: 4,     // Up
        ArrowRight: 5,  // Right
        ArrowDown: 6,   // Down
        ArrowLeft: 7    // Left
    };

    var  handleKeyDown=(event)=> {
        const bit = key_mapping[event.code];

        if (bit !== undefined) {
            event.preventDefault();
            ps2_buttons[bit+16] = 0;
        }
    }

    var handleKeyUp = (event)=> {
        const bit = key_mapping[event.code];

        if (bit !== undefined) {
            event.preventDefault();
            ps2_buttons[bit+16] = 1;
        }
    }

    // Register keyboard listeners when the element receives focus.
    var bigEndianToLittleEndian =function (value) {
        return (
            ((value & 0xFF) << 24) |
            ((value & 0xFF00) << 8) |
            ((value >>> 8) & 0xFF00) |
            ((value >>> 24) & 0xFF)
        ) >>> 0;
    };
    return {
        set_canvas(canvas_element){
            canvas_element.tabIndex = 0;
            canvas_element.addEventListener("focus", () => {
                document.addEventListener("keydown", handleKeyDown);
                document.addEventListener("keyup", handleKeyUp);
            });

             // Remove keyboard listeners and release all buttons when focus is lost.
            canvas_element.addEventListener("blur", () => {
                document.removeEventListener("keydown", handleKeyDown);
                document.removeEventListener("keyup", handleKeyUp);

                // Release all buttons.
                ps2_buttons.fill(1);
            });
   
        },
        // Convert the button states into an unsigned 32-bit integer.
        get_ps2_buttons_uint32() {
            let result = 0;

            for (let i = 0; i < 32; i++) {
                result |= (ps2_buttons[i] << i);
            }
            result=result>>>0;
            return bigEndianToLittleEndian(result) >>> 0;
        },

        // Return the button states as four little-endian bytes.
        get_ps2_buttons_bytes() {
            const value = get_ps2_buttons_uint32();

            return new Uint8Array([
                value & 0xFF,
                (value >>> 8) & 0xFF,
                (value >>> 16) & 0xFF,
                (value >>> 24) & 0xFF
            ]);
        }
    }
}