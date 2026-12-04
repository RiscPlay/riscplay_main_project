window.audio = new AudioContext();

window.channels = [];

function createChannel(frequency, waveform = "square", volume = 0.2) {

    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = waveform;
    osc.frequency.value = frequency;
    gain.gain.value = volume;

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start();

    channels.push({ osc, gain });

    return channels.length - 1;
}

function setFrequency(channel, frequency) {
    channels[channel].osc.frequency.value = frequency;
}
function setType(channel, type) {
    channels[channel].osc.type = type;
}
function setVolume(channel, volume) {
    channels[channel].gain.gain.value = volume;
}

function stopChannel(channel) {
    channels[channel].gain.gain.value = 0;
    channels[channel].osc.stop();
}
function audio_editor(options) {

    let rows = 4;
    let generate_data = (rows) => {
        let data = [];

        for (let row = 0; row < rows; row++) {
            data[row] = [];

            for (let col = 0; col < options.numberOfColumns; col++) {
                data[row].push({ 'type': '', 'freq': 10000, 'vol': 0, light: 0 });
            }
        }
        return data;
    }
    let generate_notes_pallet = () => {
        let notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        let octaves = []
        let frequencies = [];
        let convert_notes_to_freqs = {}
        for (let octave = 0; octave <= 9; octave++) {

            for (let i = 0; i < 12; i++) {

                let note = notes[i] + octave;

                let midi = (octave + 1) * 12 + i;

                let frequency = 440 * Math.pow(2, (midi - 69) / 12);

                frequencies.push({
                    note: note,
                    frequency: frequency
                });
                convert_notes_to_freqs[notes[i] + (octave + 1)] = frequency;
            }
            octaves.push({
                freqs: frequencies,
                n: (octave + 1),
            })
        }
        return { octaves, convert_notes_to_freqs };
    };



    let data = generate_data(rows);
    let { octaves, convert_notes_to_freqs, } = generate_notes_pallet();

    return {
        rows: rows,
        columns: options.numberOfColumns,
        data: data,
        element_grabbing: {},
        showPopupMenu: false,
        popUpMenuPositionX: 0,
        popUpMenuPositionY: 0,
        rowDataSelected: 0,
        colDataSelected: 0,
        volumeDataSelected: 0,
        notes: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'],
        note_selected: 'C',
        row_of_the_element_to_move: 0,
        col_of_the_element_to_move: 0,
        state_is_move_element: false,
        notes_pallet: octaves,
        convert_notes_to_freqs: convert_notes_to_freqs,
        payspeed_in_notes_by_second: 20,
        play_speed: this.payspeed_in_notes_by_second * 60,
        play_position: 70,
        chanels_were_created:false,
        toggle: function (col, row) {
            //this.data[row][col] = 1 - this.data[row][col];
        },
        dragStart(wave, note) {
            this.state_is_move_element = false;
            this.element_grabbing = { "wave": wave, 'note': note };
        },
        dragStartMatrizCell(col, row) {
            console.log("matrix cell:" + (row * this.columns + col));
        },
        drop(row, col) {
            if (this.state_is_move_element == false) {
                this.data[row][col].type = this.element_grabbing.wave;
                this.data[row][col].note = this.element_grabbing.note;

                this.data[row][col].hue = 50;
                this.data[row][col].light = 100;
                this.data[row][col].vol = 100;
            }
            else {
                let row1 = this.row_of_the_element_to_move;
                let col1 = this.col_of_the_element_to_move;
                this.data[row][col].type = this.data[row1][col1].type;
                this.data[row][col].note = this.data[row1][col1].note;
                this.data[row][col].hue = this.data[row1][col1].hue;
                this.data[row][col].light = this.data[row1][col1].light;
                this.data[row][col].vol = this.data[row1][col1].vol;
                this.data[row1][col1].type = '';
                this.data[row1][col1].light = 0;
            }

        },
        openPopUpMenu(x, y, row, col) {
            this.showPopupMenu = true;
            this.popUpMenuPositionX = x - 10;
            this.popUpMenuPositionY = y;
            this.rowDataSelected = row;
            this.colDataSelected = col;
            this.volumeDataSelected = this.data[row][col].vol;
            console.log(x + "  " + y);
        },
        updateVolume() {
            this.data[this.rowDataSelected][this.colDataSelected].vol = this.volumeDataSelected
            this.data[this.rowDataSelected][this.colDataSelected].light = this.volumeDataSelected
            //this.data[this.rowDataSelected][this.colDataSelected].hue=Math.round(((this.frequencyDataSelected-20)/(20000-20))*255)
            //this.data[this.rowDataSelected][this.colDataSelectedl].freq=this.frequencyDataSelected;
        },
        dragStartMoveElement(row, col) {
            this.state_is_move_element = true;
            this.row_of_the_element_to_move = row
            this.col_of_the_element_to_move = col
        },
        deleteNote(row,col){
            this.data[row][col].type='';
            this.data[row][col].light=0;
            this.data[row][col].vol=0;

        },
        async playNote(note,type){
            if(this.chanels_were_created==false){
                createChannel(200, "sine", 0.0);
                createChannel(200, "triangle", 0.0);
                createChannel(200, "sawtooth", 0.0);
                createChannel(200, "square", 0.0);
                this.chanels_were_created=true;
            }
            setType(0, type);
            setVolume(0,0.25);
            let freq=convert_notes_to_freqs[note];
            setFrequency(0,freq);
            await new Promise(resolve => setTimeout(resolve, 500));
            setVolume(0, 0);
        },
        async play() {
            if(this.chanels_were_created==false){
                createChannel(200, "sine", 0.0);
                createChannel(200, "triangle", 0.0);
                createChannel(200, "sawtooth", 0.0);
                createChannel(200, "square", 0.0);
                this.chanels_were_created=true;
            }
            let inc_by_tick = this.play_speed * 0.016;
            let pixel_where_play_stay = 0;
            let last_position_in_data = -1;
            let last_freq=[-1,-1,-1,-1];
            let last_vol=[-1,-1,-1,-1];
            let last_type=['','','',''];
            while (true) {

                pixel_where_play_stay = pixel_where_play_stay + inc_by_tick;
                this.play_position = Math.floor(pixel_where_play_stay);

                if (pixel_where_play_stay < (this.columns * 60) || Math.floor(this.play_position / 60) >=this.columns) {
                    await new Promise(resolve => setTimeout(resolve, 0.016));
                    let position_in_data = Math.floor(this.play_position / 60);
                    
                    if (last_position_in_data == -1 || last_position_in_data != position_in_data) {
                        last_position_in_data=position_in_data;
                        for (let row = 0; row < 4; row++) {
                            if (data[row][position_in_data].type == '') {
                                setVolume(row, 0);
                                last_freq[row]=-1;
                                last_type[row]='';
                                last_vol[row]=-1;
                            }
                            else{
                                 if(last_type[row]!=data[row][position_in_data].type)
                                    setType(row, data[row][position_in_data].type);
                                if(last_vol[row]!=data[row][position_in_data].vol/100)
                                    setVolume(row,(data[row][position_in_data].vol/100)*0.25);
                                let freq=convert_notes_to_freqs[data[row][position_in_data].note];
                                if(last_freq[row]!=freq)
                                    setFrequency(row,freq);
                                last_freq[row]=freq;
                                last_type[row]=data[row][position_in_data].type
                                last_vol[row]=data[row][position_in_data].vol/100;
                            }
                        }
                    }
                }
                else {
                    setVolume(0, 0);
                    setVolume(1, 0);
                    setVolume(2, 0);
                    setVolume(3, 0);
                    break;
                }
            }
        },
        set_payspeed() {
            this.play_speed = this.payspeed_in_notes_by_second * 60;
        }
    }
}