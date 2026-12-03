import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
CustomEase.create('aOut', 'M0,0 C0.16,1 0.3,1 1,1');
CustomEase.create('aInOut', 'M0,0 C0.7,0 0.15,1 1,1');
CustomEase.create('macIn', '.2,.8,.2,1');
CustomEase.create('genie', '.55,0,.4,1');
CustomEase.create('zoomIn', '.2,.85,.25,1');
CustomEase.create('hopUp', '.2,.6,.35,1');
CustomEase.create('hopDown', '.6,0,.85,.4');

export { gsap, ScrollTrigger, SplitText };
