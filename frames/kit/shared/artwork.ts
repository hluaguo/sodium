/** Decode only when the piece becomes visible. Supply static URLs so bundlers
 * and the portable kit can both discover and include the original image files. */
export function artwork(urls: Record<string,URL>) {
  const images:Record<string,HTMLImageElement>={}
  let pending:Promise<void>|undefined
  async function decode(){
    await Promise.all(Object.entries(urls).map(async([key,url])=>{
      const image=new Image()
      image.src=url.href
      await image.decode()
      images[key]=image
    }))
  }
  return {
    images,
    prepare() {
      pending??=decode().catch(error=>{pending=undefined;throw error})
      return pending
    },
  }
}
