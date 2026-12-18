import shot0 from '../assets/book/00.jpg'
import shot1 from '../assets/book/01.jpg'
import shot2 from '../assets/book/02.jpg'
import shot3 from '../assets/book/03.jpg'
import shot4 from '../assets/book/04.jpg'
import shot5 from '../assets/book/05.jpg'
import shot6 from '../assets/book/06.jpg'
import shot7 from '../assets/book/07.jpg'
import shot8 from '../assets/book/08.jpg'
import shot9 from '../assets/book/09.jpg'
import shot10 from '../assets/book/10.jpg'
import shot11 from '../assets/book/11.jpg'
import shot12 from '../assets/book/12.jpg'
import shot13 from '../assets/book/13.jpg'
import shot14 from '../assets/book/14.jpg'
import shot15 from '../assets/book/15.jpg'
import shot16 from '../assets/book/16.jpg'
import shot17 from '../assets/book/17.jpg'
import shot18 from '../assets/book/18.jpg'
import shot19 from '../assets/book/19.jpg'
import shot20 from '../assets/book/20.jpg'
const shots=[shot0,shot1,shot2,shot3,shot4,shot5,shot6,shot7,shot8,shot9,shot10,shot11,shot12,shot13,shot14,shot15,shot16,shot17,shot18,shot19,shot20]
const changes=[0,3.5,6.6,10.5,14.1,18.2,22,26.75,31,36,43,49,55.8,60,65.6,72,76.9,83,87.3,91.1,96.7]
// If a GPU is unavailable, the illustrated version can still tell the whole story.
export function picture(t,cover){
 let n=0
 if(!cover)while(n+1<changes.length&&t>=changes[n+1])n++
 return shots[n]
}
