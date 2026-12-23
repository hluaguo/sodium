import { moving, seekMedia } from "./footage.ts"
import { paint, type Motion, type FrameProps } from "./frame.ts"
import { dimensions, type Ratio } from "./framing.ts"

/** Six delivery frames with absolute timecodes. Seek the recording for each
 * sample in turn, even when a camera mark holds or reverses the source. */
export async function contactSheet(piece:Motion & {ratio?:Ratio},props:FrameProps=piece.defaults) {
  const board=document.createElement("canvas")
  const c=board.getContext("2d")!
  const ratio=piece.ratio??"16:9"
  const {width:w,height:h}=dimensions(ratio,ratio==="16:9"?800:ratio==="9:16"?540:640)
  board.width=w*3+128
  board.height=260+h*2
  c.fillStyle="#161616"
  c.fillRect(0,0,board.width,board.height)
  const canvas=document.createElement("canvas")
  canvas.width=w*2
  canvas.height=h*2
  const image=canvas.getContext("2d")!
  c.imageSmoothingQuality="high"
  c.fillStyle="#ffffff"
  c.font='600 37px "Geist Variable"'
  c.fillText(piece.name,32,61,board.width-432)
  c.fillStyle="#b4b4b4"
  c.font='500 24px "Geist Mono Variable"'
  c.textAlign="right"
  c.fillText("Sodium Frames"+(ratio==="16:9"?"":"  /  "+ratio),board.width-32,58)
  for (const [i,[t,label]] of piece.samples.entries()) {
    const x=32+(i%3)*(w+32)
    const y=95+Math.floor(i/3)*(h+85)
    if(moving(props.images))await seekMedia(props.images,t*piece.duration)
    paint(image,piece,t,props)
    c.drawImage(canvas,x,y,w,h)
    c.fillStyle="#ffffff"
    c.textAlign="left"
    c.font='500 27px "Geist Variable"'
    c.fillText(label,x,y+h+40,w-136)
    c.textAlign="right"
    c.font='450 23px "Geist Mono Variable"'
    c.fillStyle="#b4b4b4"
    c.fillText((t*piece.duration).toFixed(2)+"s",x+w,y+h+40)
  }
  return board
}
