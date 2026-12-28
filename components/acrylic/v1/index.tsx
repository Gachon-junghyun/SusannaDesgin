import type { Part } from "../inquiry";
import Bar from "./Bar";
import Company from "./Company";
import Contact from "./Contact";
import Footer from "./Footer";
import Header from "./Header";
import Hero from "./Hero";
import Order from "./Order";
import Panels from "./Panels";
import Process from "./Process";
import { v1Fonts } from "./fonts";
import { OrderProvider } from "./orderState";
import "./v1.css";

/** 1안. 구역 순서와 자리의 근거는 v1.css 의 머리말에 있습니다. `item` 은 주소의 ?item= 으로 처음부터 열어 둘 품목입니다. */
export default function V1({ item }: { item: Part | null }) {
  return (
    <div className={`v1 ${v1Fonts}`}>
      <OrderProvider initial={item}>
        <a href="#order" className="skip-link">주문으로 바로가기</a>
        <Header />
        <Hero />
        <Panels />
        <Order />
        <Contact />
        <Process />
        <Company />
        <Footer />
        <Bar />
      </OrderProvider>
    </div>
  );
}
