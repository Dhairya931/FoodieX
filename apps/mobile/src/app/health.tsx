import {api} from '@/lib/axios';
import { useQuery } from '@tanstack/react-query';
import { HealthCheckResponse } from "@food-delivery/types";
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export default function HomeScreen() {
  const{data: health, error, isLoading} = useQuery<HealthCheckResponse>({
    queryKey:['health'],
    queryFn: () => api.get<HealthCheckResponse>('/health').then((res) => res.data)
  })

  return (
    <View style={styles.container}>
      <Text style={styles.tittle}>FoodeX</Text>
      <Text style={styles.subtittle}>Connection Text</Text>

      {isLoading && <ActivityIndicator size="large" color="ff6b35"/>}
      {health && (
        <View style={styles.statusBox}>
          <Text style={styles.statusText}>API Status: {health.status}</Text>
          <Text style={styles.timeStampText}>
            {new Date(health.timestamp).toLocaleDateString()}
          </Text>

        </View>
      )}
      {error && <View style={styles.errorBox}>
        <Text style={styles.errorText}>Couldn't able to reach server</Text>
        </View>}
    </View>
  )
  
}
const styles = StyleSheet.create({
  container: {
    flex:1,
    alignItems:"center",
    justifyContent:"center",
    backgroundColor:"#fff",
    padding:24,
  },
  tittle:{
    fontSize:32,
    fontWeight:"700",
    marginBottom:6
  },
  subtittle:{
    fontSize:14,
    color:"#999",
    marginBottom:32,
  },
  statusBox:{
    backgroundColor:"#f0fff4",
    borderRadius:12,
    padding:20,
    alignItems:"center",
    width:"100%",
  },
  statusText:{
    fontSize:18,
    fontWeight:"600",
    color:"#22543D"
  },
  timeStampText:{
    fontSize:16,
    color:"#000",
    marginTop:6
  },
  errorBox:{
    backgroundColor:"#fff5f5",
    borderRadius:12,
    padding:20,
    alignItems:"center",
    width:"100%",
  },
  errorText:{
    fontSize:18,
    fontWeight:"600",
    color:"#e53e3e",
    textAlign:"center",
    lineHeight:22,
  }
})