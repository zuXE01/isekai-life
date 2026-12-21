export default function SchoolLandscape({ school }: { school: string }) {
  return <img className="card-landscape school-landscape" src={`${import.meta.env.BASE_URL}art/schools/${school}.png`}
    width={240} height={80} alt="" />
}
