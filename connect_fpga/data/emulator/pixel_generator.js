function pixel_generator(sdram){
    const width = 320;
    const height = 180;

    let ctx = null;
    let imageData = null; 
    let pixels =  null; 

    var draw_image_was_called=false;
    var previus_promise=null;
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    var last_call_of_draw_image= Date.now();
    const drawImage= async (addr)=> {
        last_call_of_draw_image= Date.now();
        for (let i = 0; i < width * height; i++) {

            const color = sdram[addr + i];
            const index = i * 4;

            pixels[index]     = (color >>> 16) & 0xFF;
            pixels[index + 1] = (color >>> 8) & 0xFF;
            pixels[index + 2] = color & 0xFF;
            pixels[index + 3] = 255;
        }

        ctx.putImageData(imageData, 0, 0);
        
    };
    return {
        async set_sdram_addr(addr,v1){
            if(draw_image_was_called==true){
                await previus_promise;
                let t2=Date.now();
                let elapsed = t2 - last_call_of_draw_image;
                if (elapsed < 16.6667)
                    await sleep(16.6667 - elapsed);
                
            }
            previus_promise =drawImage(addr);
            draw_image_was_called=true;
        },
        set_html_canvas(canvas){
            ctx = canvas.getContext("2d");
            imageData =ctx.createImageData(width, height);
            pixels = imageData.data;
        }
    }
}