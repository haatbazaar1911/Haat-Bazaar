import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Haat Bazaar – Refer a friend and both get ₹100 Coins";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"space-between",padding:"66px",background:"#f8f6ed",color:"#174c38",fontFamily:"sans-serif"}}>
      <div style={{display:"flex",alignItems:"center",gap:"28px"}}>
        <div style={{width:"132px",height:"132px",borderRadius:"34px",background:"#174c38",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:54,fontWeight:800}}>हात</div>
        <div style={{display:"flex",flexDirection:"column"}}>
          <div style={{fontSize:54,fontWeight:800,color:"#174c38"}}>Haat Bazaar</div>
          <div style={{fontSize:24,color:"#8a785e"}}>Apne Bazaar Se, Apne Ghar Tak</div>
        </div>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:"20px"}}>
        <div style={{fontSize:64,fontWeight:800,lineHeight:1.1}}>Invite a friend. Both get ₹100!</div>
        <div style={{fontSize:32,color:"#53665a"}}>Share your local market. Earn Haat Bazaar Coins on the first order.</div>
      </div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:26,color:"#8a785e"}}>
        <span>Shop local. Support local.</span><span>haat-bazaar.in</span>
      </div>
    </div>,
    size
  );
}
